/// <reference lib="webworker" />
/**
 * Python runtime, isolated in a worker.
 *
 * Learner code runs here so that an infinite loop freezes this worker, not the
 * app. The main thread enforces a timeout and simply terminates and replaces
 * the worker -- the only reliable way to stop runaway Python in a browser.
 */

interface PyodideLike {
  runPythonAsync(code: string): Promise<unknown>;
  globals: { set(name: string, value: unknown): void };
}

type InMsg =
  | { type: 'init'; indexURL: string }
  | { type: 'run'; id: number; source: string; expressions: string[] };

let pyodide: Promise<PyodideLike> | null = null;

// The harness mirrors packages/content/test/pyrunner.py exactly, so code that
// passes the content suite on the server passes here for the learner.
const HARNESS = `
import io, contextlib, json

def __devlingo_run(src, exprs):
    ns = {"__name__": "__main__"}
    out = io.StringIO()
    res = {"stdout": "", "error": None, "results": []}
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(src, "<your code>", "exec"), ns)
    except SyntaxError as e:
        res["error"] = f"SyntaxError on line {e.lineno}: {e.msg}"
    except Exception as e:
        res["error"] = f"{type(e).__name__}: {e}"
    if res["error"] is None:
        for expr in exprs:
            try:
                with contextlib.redirect_stdout(out):
                    value = eval(expr, ns)
                res["results"].append({"actual": repr(value)})
            except Exception as e:
                res["results"].append({"error": f"{type(e).__name__}: {e}"})
    res["stdout"] = out.getvalue()[:4000]
    return json.dumps(res)
`;

async function boot(indexURL: string): Promise<PyodideLike> {
  // Load the runtime we serve ourselves, bypassing the bundler entirely.
  const mod = (await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)) as {
    loadPyodide(opts: { indexURL: string }): Promise<PyodideLike>;
  };
  const py = await mod.loadPyodide({ indexURL });
  await py.runPythonAsync(HARNESS);
  return py;
}

self.onmessage = async (event: MessageEvent<InMsg>) => {
  const msg = event.data;
  if (msg.type === 'init') {
    pyodide ??= boot(msg.indexURL);
    try {
      await pyodide;
      self.postMessage({ type: 'ready' });
    } catch (err) {
      pyodide = null;
      self.postMessage({ type: 'init-error', error: String(err) });
    }
    return;
  }
  if (msg.type === 'run') {
    try {
      if (!pyodide) throw new Error('Python runtime not initialised');
      const py = await pyodide;
      py.globals.set('__src', msg.source);
      py.globals.set('__exprs', msg.expressions);
      const raw = (await py.runPythonAsync('__devlingo_run(__src, list(__exprs))')) as string;
      self.postMessage({ type: 'result', id: msg.id, result: JSON.parse(raw) });
    } catch (err) {
      self.postMessage({ type: 'result', id: msg.id, result: { stdout: '', error: String(err), results: [] } });
    }
  }
};
