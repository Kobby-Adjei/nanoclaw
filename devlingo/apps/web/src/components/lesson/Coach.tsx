import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { Mascot, type Mood } from '../ui/Mascot';
import { sfx } from '../../lib/sound';
import { say } from '../../lib/voice';

/** Milliseconds per character: quick enough to never feel like waiting. */
const TYPE_MS = 22;

/** Splits "Use **two** servers" into plain and highlighted runs. */
function runs(text: string): Array<{ text: string; key: boolean }> {
  return text.split('**').map((t, i) => ({ text: t, key: i % 2 === 1 })).filter((r) => r.text);
}

/**
 * Byte, coaching beside the question: a short line in a speech bubble, typed
 * out as if spoken, with the words that matter in colour. The bubble is sized
 * to the whole line from the start, so nothing below it jumps while it types.
 */
export function Coach({ line, mood, label, speak }: {
  line: string;
  mood: Mood;
  label?: string;
  /** Read the line aloud: `studio` allows a recording (never for private courses). */
  speak?: { say?: string; studio: boolean } | null;
}) {
  const reduce = useReducedMotion() ?? false;
  const plain = runs(line);
  const total = plain.reduce((n, r) => n + r.text.length, 0);
  const [shown, setShown] = useState(reduce ? total : 0);

  // A new line pops in, and Byte says it when it is worth hearing.
  useEffect(() => {
    sfx.bubble();
    if (speak) say(line, speak);
    // Keyed on the words only: a mood change alone is not a new line.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line]);

  useEffect(() => {
    if (reduce) { setShown(total); return; }
    setShown(0);
    let n = 0;
    const t = window.setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= total) window.clearInterval(t);
    }, TYPE_MS);
    return () => window.clearInterval(t);
  }, [line, total, reduce]);

  // Typed part visible, the rest laid out but hidden, so wrapping never changes.
  let left = shown;
  const parts: ReactNode[] = plain.map((r, i) => {
    const vis = r.text.slice(0, Math.max(0, left));
    const hid = r.text.slice(vis.length);
    left -= r.text.length;
    const cls = r.key ? 'coach-key' : undefined;
    return (
      <span key={i} className={cls}>
        {vis}
        {hid && <span className="coach-rest">{hid}</span>}
      </span>
    );
  });

  return (
    <div className="coach">
      <div className="coach-byte">
        <Mascot mood={mood} size={68} interactive={false} />
      </div>
      <motion.div
        className="coach-bubble"
        initial={reduce ? false : { scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 520, damping: 26 }}
        // Screen readers get the whole line at once, not letter by letter.
        aria-label={line.replace(/\*\*/g, '')}
        role="note"
      >
        {label && <span className="coach-label">{label}</span>}
        <span aria-hidden>{parts}</span>
      </motion.div>
    </div>
  );
}
