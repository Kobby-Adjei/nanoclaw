import { motion } from 'framer-motion';
import { useCallback, useState } from 'react';
import { sfx } from '../../../lib/sound';
import { haptic } from '../../../lib/haptics';
import { CodeView } from '../../ui/primitives';
import { Icon } from '../../ui/Icon';
import { useNumberKeys, type ExerciseProps } from './shared';

type Opt = { id: string; label: string; code?: boolean };

/** Option tiles shared by choice and predict-output. */
function OptionList({
  options, selected, onSelect, checked, correctId,
}: {
  options: Opt[];
  selected: string | null;
  onSelect(id: string): void;
  checked: boolean;
  correctId: string;
}) {
  const pick = useCallback((i: number) => {
    const o = options[i];
    if (o) onSelect(o.id);
  }, [options, onSelect]);
  useNumberKeys(options.length, pick, !checked);

  return (
    <div className="stack" style={{ gap: 10 }} role="radiogroup">
      {options.map((o, i) => {
        const isSel = selected === o.id;
        const state = !checked
          ? isSel ? 'selected' : ''
          : o.id === correctId ? 'correct' : isSel ? 'wrong' : 'dim';
        return (
          <motion.button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={isSel}
            className={`tile ${state}`}
            disabled={checked}
            onClick={() => { sfx.tap(); haptic.tap(); onSelect(o.id); }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 * i, type: 'spring', stiffness: 400, damping: 30 }}
          >
            <span className="key">{i + 1}</span>
            <span className={o.code ? 'mono' : undefined} style={{ whiteSpace: 'pre-wrap' }}>{o.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

export function ChoiceEx({ exercise: e, onAnswer, checked }: ExerciseProps<'choice'>) {
  const [sel, setSel] = useState<string | null>(null);
  const select = useCallback((id: string) => { setSel(id); onAnswer({ kind: 'choice', optionId: id }); }, [onAnswer]);
  return (
    <div className="stack" style={{ gap: 16 }}>
      <h2 className="lesson-prompt">{e.prompt}</h2>
      {e.code && <CodeView block={e.code} />}
      <OptionList options={e.options} selected={sel} onSelect={select} checked={checked} correctId={e.correctOptionId} />
    </div>
  );
}

export function MultiChoiceEx({ exercise: e, onAnswer, checked }: ExerciseProps<'multi_choice'>) {
  const [sel, setSel] = useState<string[]>([]);
  const toggle = useCallback((id: string) => {
    sfx.tap();
    setSel((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      onAnswer(next.length ? { kind: 'multi_choice', optionIds: next } : null);
      return next;
    });
  }, [onAnswer]);
  const byIndex = useCallback((i: number) => { const o = e.options[i]; if (o) toggle(o.id); }, [e.options, toggle]);
  useNumberKeys(e.options.length, byIndex, !checked);

  return (
    <div className="stack" style={{ gap: 16 }}>
      <h2 className="lesson-prompt">{e.prompt}</h2>
      {e.code && <CodeView block={e.code} />}
      <div className="stack" style={{ gap: 10 }}>
        {e.options.map((o, i) => {
          const on = sel.includes(o.id);
          const isRight = e.correctOptionIds.includes(o.id);
          const state = !checked ? (on ? 'selected' : '') : isRight ? 'correct' : on ? 'wrong' : 'dim';
          return (
            <motion.button
              key={o.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              className={`tile ${state}`}
              disabled={checked}
              onClick={() => toggle(o.id)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 * i }}
            >
              <span className="key" style={on || (checked && isRight) ? { background: 'currentColor', borderColor: 'currentColor' } : undefined}>
                {on || (checked && isRight) ? <Icon name="check" size={18} color="#fff" /> : i + 1}
              </span>
              <span className={o.code ? 'mono' : undefined}>{o.label}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export function PredictOutputEx({ exercise: e, onAnswer, checked }: ExerciseProps<'predict_output'>) {
  const [sel, setSel] = useState<string | null>(null);
  const [text, setText] = useState('');
  const select = useCallback((id: string) => { setSel(id); onAnswer({ kind: 'predict_output', optionId: id }); }, [onAnswer]);

  return (
    <div className="stack" style={{ gap: 16 }}>
      <h2 className="lesson-prompt">{e.prompt}</h2>
      <CodeView block={e.code} />
      {e.options ? (
        <OptionList options={e.options.map((o) => ({ ...o, code: true }))} selected={sel} onSelect={select} checked={checked} correctId={e.correctOptionId!} />
      ) : (
        <label className="stack" style={{ gap: 8 }}>
          <span className="muted" style={{ fontSize: 14 }}>Type the exact output</span>
          <textarea
            className="text"
            rows={Math.max(2, (e.expectedOutput ?? '').split('\n').length)}
            value={text}
            disabled={checked}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder="Output..."
            onChange={(ev) => {
              setText(ev.target.value);
              onAnswer(ev.target.value.trim() ? { kind: 'predict_output', text: ev.target.value } : null);
            }}
          />
        </label>
      )}
    </div>
  );
}

export function TrueFalseEx({ exercise: e, onAnswer, checked }: ExerciseProps<'true_false'>) {
  const [sel, setSel] = useState<boolean | null>(null);
  const pick = useCallback((v: boolean) => { sfx.tap(); haptic.tap(); setSel(v); onAnswer({ kind: 'true_false', value: v }); }, [onAnswer]);
  useNumberKeys(2, useCallback((i: number) => pick(i === 0), [pick]), !checked);

  return (
    <div className="stack" style={{ gap: 16 }}>
      <h2 className="lesson-prompt">True or false?</h2>
      <motion.div className="card" initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ fontSize: 19, lineHeight: 1.45, fontWeight: 800 }}>
        {e.claim}
      </motion.div>
      {e.code && <CodeView block={e.code} />}
      <div className="row" style={{ gap: 12 }}>
        {[true, false].map((v, i) => {
          const isSel = sel === v;
          const state = !checked ? (isSel ? 'selected' : '') : v === e.isTrue ? 'correct' : isSel ? 'wrong' : 'dim';
          return (
            <button
              key={String(v)}
              type="button"
              className={`tile ${state}`}
              disabled={checked}
              onClick={() => pick(v)}
              style={{ justifyContent: 'center', flexDirection: 'column', gap: 6, minHeight: 100, fontSize: 18 }}
              aria-pressed={isSel}
            >
              <Icon name={v ? 'check' : 'x'} size={30} color={state === 'dim' ? 'var(--text-faint)' : v ? 'var(--ok)' : 'var(--bad)'} />
              {v ? 'True' : 'False'}
              <span className="faint" style={{ fontSize: 12 }}>{i + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function NumericEx({ exercise: e, onAnswer, checked }: ExerciseProps<'numeric'>) {
  const [raw, setRaw] = useState('');
  return (
    <div className="stack" style={{ gap: 16 }}>
      <h2 className="lesson-prompt">{e.prompt}</h2>
      {e.code && <CodeView block={e.code} />}
      <div className="row" style={{ gap: 10 }}>
        <input
          className="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label="Your answer"
          placeholder="Your answer"
          value={raw}
          disabled={checked}
          autoFocus
          style={{ fontSize: 24, fontWeight: 800, textAlign: 'center', fontFamily: 'var(--mono)' }}
          onChange={(ev) => {
            // Accept commas as thousands separators: "1,000" means 1000.
            const v = ev.target.value;
            setRaw(v);
            const n = Number(v.replace(/,/g, '').trim());
            onAnswer(v.trim() !== '' && Number.isFinite(n) ? { kind: 'numeric', value: n } : null);
          }}
        />
        {e.unit && <span className="pill" style={{ fontSize: 16, padding: '10px 14px' }}>{e.unit}</span>}
      </div>
      {e.tolerance ? <p className="faint" style={{ fontSize: 13 }}>Answers within {e.tolerance} count.</p> : null}
    </div>
  );
}

export function HotspotEx({ exercise: e, onAnswer, checked }: ExerciseProps<'hotspot'>) {
  const [line, setLine] = useState<number | null>(null);
  return (
    <div className="stack" style={{ gap: 16 }}>
      <h2 className="lesson-prompt">{e.prompt}</h2>
      <CodeView
        block={e.code}
        onLineTap={(n) => {
          if (checked) return;
          sfx.tap();
          setLine(n);
          onAnswer({ kind: 'hotspot', line: n });
        }}
        lineState={(n) => {
          if (!checked) return n === line ? 'selected' : undefined;
          if (n === e.correctLine) return 'correct';
          return n === line ? 'wrong' : undefined;
        }}
      />
      <p className="faint center" style={{ fontSize: 14 }}>Tap a line</p>
    </div>
  );
}
