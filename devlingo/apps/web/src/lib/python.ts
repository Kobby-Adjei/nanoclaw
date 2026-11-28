/**
 * Main-thread client for the Python worker: lazy boot, a run timeout, and
 * automatic replacement of a worker that had to be killed.
 */

import type { CodeTestResult } from '@devlingo/core';

export interface RunOutput {
  stdout: string;
  error: string | null;
  results: Array<{ actual?: string; error?: string }>;
}

export type PythonStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Generous: first-run JIT warm-up can be slow on phones. */
const RUN_TIMEOUT_MS = 6000;

let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let status: PythonStatus = 'idle';
let nextId = 1;
const listeners = new Set<(s: PythonStatus) => void>();

function setStatus(s: PythonStatus): void {
  status = s;
  listeners.forEach((fn) => fn(s));
}

export function pythonStatus(): PythonStatus {
  return status;
}

export function onPythonStatus(fn: (s: PythonStatus) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function indexURL(): string {
  return new URL('./pyodide/', document.baseURI).href;
}

/** Start loading Python. Safe to call repeatedly; call it early to hide latency. */
export function warmPython(): Promise<void> {
  if (ready) return ready;
  setStatus('loading');
  worker = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' });
  const w = worker;
  ready = new Promise<void>((resolve, reject) => {
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'ready') {
        w.removeEventListener('message', onMsg);
        setStatus('ready');
        resolve();
      } else if (e.data?.type === 'init-error') {
        w.removeEventListener('message', onMsg);
        reset();
        setStatus('error');
        reject(new Error(e.data.error));
      }
    };
    w.addEventListener('message', onMsg);
    w.addEventListener('error', () => {
      reset();
      setStatus('error');
      reject(new Error('Python worker failed to start'));
    });
    w.postMessage({ type: 'init', indexURL: indexURL() });
  });
  return ready;
}

function reset(): void {
  worker?.terminate();
  worker = null;
  ready = null;
}

/** Run learner source, then evaluate each test expression. */
export async function runPython(source: string, expressions: string[]): Promise<RunOutput> {
  await warmPython();
  const w = worker!;
  const id = nextId++;
  return new Promise<RunOutput>((resolve) => {
    const timer = window.setTimeout(() => {
      w.removeEventListener('message', onMsg);
      // The only way to stop runaway Python: kill the worker, then rebuild it
      // in the background so the next run is ready.
      reset();
      setStatus('loading');
      void warmPython().catch(() => undefined);
      resolve({
        stdout: '',
        error: `Your code ran for more than ${RUN_TIMEOUT_MS / 1000} seconds. Is there a loop that never ends?`,
        results: [],
      });
    }, RUN_TIMEOUT_MS);
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type !== 'result' || e.data.id !== id) return;
      window.clearTimeout(timer);
      w.removeEventListener('message', onMsg);
      resolve(e.data.result as RunOutput);
    };
    w.addEventListener('message', onMsg);
    w.postMessage({ type: 'run', id, source, expressions });
  });
}

/** Turn a run into graded test results for the engine. */
export function toTestResults(
  tests: Array<{ expression: string; expected: string }>,
  out: RunOutput,
): CodeTestResult[] {
  if (out.error) {
    return tests.map((t) => ({ expression: t.expression, expected: t.expected, actual: '', passed: false, error: out.error ?? undefined }));
  }
  return tests.map((t, i) => {
    const r = out.results[i];
    const actual = r?.actual ?? '';
    return {
      expression: t.expression,
      expected: t.expected,
      actual,
      passed: !r?.error && actual === t.expected,
      ...(r?.error ? { error: r.error } : {}),
    };
  });
}
