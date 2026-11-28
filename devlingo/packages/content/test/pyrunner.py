"""Execute content snippets for the content test suite.

Reads a JSON list of jobs on stdin and writes a JSON list of results. Each job
runs in a fresh namespace. This mirrors what the browser does with Pyodide, so
if a snippet passes here it behaves the same for the learner.
"""
import contextlib
import io
import json
import sys


def run_output(source):
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            exec(compile(source, "<snippet>", "exec"), {"__name__": "__main__"})
        return {"stdout": buf.getvalue()}
    except Exception as exc:  # noqa: BLE001 - report every failure to the test
        return {"stdout": buf.getvalue(), "error": f"{type(exc).__name__}: {exc}"}


def run_tests(source, expressions):
    ns = {"__name__": "__main__"}
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            exec(compile(source, "<solution>", "exec"), ns)
    except Exception as exc:  # noqa: BLE001
        return {"error": f"{type(exc).__name__}: {exc}", "results": []}
    results = []
    for expr in expressions:
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                results.append({"actual": repr(eval(expr, ns))})
        except Exception as exc:  # noqa: BLE001
            results.append({"error": f"{type(exc).__name__}: {exc}"})
    return {"results": results}


jobs = json.load(sys.stdin)
out = []
for job in jobs:
    if job["type"] == "output":
        out.append(run_output(job["source"]))
    else:
        out.append(run_tests(job["source"], job["expressions"]))
json.dump(out, sys.stdout)
