import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { onPythonStatus, pythonStatus, runPython, toTestResults, warmPython, type PythonStatus, type RunOutput } from '../../../lib/python';
import { Icon } from '../../ui/Icon';
import type { ExerciseProps } from './shared';

/**
 * Code challenge. The draft answer is just the source; the lesson player runs
 * the full (hidden included) test suite on CHECK. The Run button here executes
 * only the visible tests, so the learner can iterate without spending a heart.
 */
export function CodeWriteEx({
  exercise: e, onAnswer, checked, onSkip,
}: ExerciseProps<'code_write'> & { onSkip(): void }) {
  const [source, setSource] = useState(e.starter);
  const [status, setStatus] = useState<PythonStatus>(pythonStatus());
  const [running, setRunning] = useState(false);
  const [out, setOut] = useState<RunOutput | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const visible = e.tests.filter((t) => !t.hidden);

  useEffect(() => {
    const off = onPythonStatus(setStatus);
    void warmPython().catch(() => undefined);
    return () => { off(); };
  }, []);

  useEffect(() => {
    onAnswer({ kind: 'code_write', source, results: [] });
  }, [source, onAnswer]);

  const run = async () => {
    setRunning(true);
    try {
      setOut(await runPython(source, visible.map((t) => t.expression)));
    } finally {
      setRunning(false);
    }
  };

  /** Editor niceties: Tab indents four spaces, Enter keeps indentation. */
  const onKeyDown = (ev: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = ev.currentTarget;
    const { selectionStart: s, selectionEnd: end, value } = el;
    const apply = (text: string, caret: number) => {
      const next = value.slice(0, s) + text + value.slice(end);
      setSource(next);
      requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = caret; });
    };
    if (ev.key === 'Tab') {
      ev.preventDefault();
      apply('    ', s + 4);
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      const lineStart = value.lastIndexOf('\n', s - 1) + 1;
      const line = value.slice(lineStart, s);
      const indent = line.match(/^ */)?.[0] ?? '';
      const extra = line.trimEnd().endsWith(':') ? '    ' : '';
      apply(`\n${indent}${extra}`, s + 1 + indent.length + extra.length);
    } else if ((ev.metaKey || ev.ctrlKey) && ev.key === "'") {
      ev.preventDefault();
      void run();
    }
  };

  const results = out ? toTestResults(visible, out) : null;
  const lines = source.split('\n').length;

  return (
    <div className="stack" style={{ gap: 14 }}>
      <h2 className="lesson-prompt" style={{ fontSize: 19 }}>{e.prompt}</h2>

      {e.examples && (
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {e.examples.map((ex) => (
            <span key={ex.call} className="pill mono" style={{ fontSize: 13 }}>{ex.call} → {ex.returns}</span>
          ))}
        </div>
      )}

      <div style={{ position: 'relative' }}>
        <textarea
          ref={area}
          className="text editor"
          aria-label="Code editor"
          value={source}
          rows={Math.max(6, lines + 1)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          disabled={checked}
          onChange={(ev) => setSource(ev.target.value)}
          onKeyDown={onKeyDown}
        />
        <span className="pill" style={{ position: 'absolute', top: 8, right: 8, fontSize: 11, padding: '2px 8px' }}>Python</span>
      </div>

      {status === 'error' ? (
        <div className="card" style={{ borderColor: 'var(--bad)', background: 'var(--bad-light)' }}>
          <p style={{ color: 'var(--bad-shadow)', marginBottom: 10 }}>Python could not load, so this challenge cannot be checked right now.</p>
          <button type="button" className="btn ghost block" onClick={onSkip}>Skip this challenge</button>
        </div>
      ) : (
        <div className="row" style={{ gap: 10 }}>
          <button type="button" className="btn ghost" disabled={checked || running || status !== 'ready'} onClick={() => void run()} style={{ minHeight: 44 }}>
            <Icon name="play" size={16} color="currentColor" />
            {status !== 'ready' ? 'Loading Python…' : running ? 'Running…' : 'Run'}
          </button>
          <span className="faint" style={{ fontSize: 13 }}>Runs the visible tests. CHECK runs them all.</span>
        </div>
      )}

      {out && results && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="stack" style={{ gap: 6 }}>
          {out.error && <pre className="code" style={{ padding: 12, color: 'var(--bad)', whiteSpace: 'pre-wrap' }}>{out.error}</pre>}
          {!out.error && results.map((r) => (
            <div key={r.expression} className="row mono" style={{ gap: 8, fontSize: 13.5 }}>
              <Icon name={r.passed ? 'check' : 'x'} size={16} color={r.passed ? 'var(--ok)' : 'var(--bad)'} />
              <span style={{ overflowX: 'auto', whiteSpace: 'nowrap' }}>
                {r.expression} → {r.error ?? r.actual}
                {!r.passed && !r.error && <span className="faint"> (want {r.expected})</span>}
              </span>
            </div>
          ))}
          {out.stdout && (
            <pre className="code" style={{ padding: 12, fontSize: 13, whiteSpace: 'pre-wrap' }}>{out.stdout}</pre>
          )}
        </motion.div>
      )}
    </div>
  );
}
