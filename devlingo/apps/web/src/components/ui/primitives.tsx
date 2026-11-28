import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CodeBlock } from '@devlingo/core';
import { highlightPython } from '../../lib/highlight';
import { Icon } from './Icon';

// ---------------------------------------------------------------------------
// Lesson progress bar
// ---------------------------------------------------------------------------

/**
 * Fills on a spring so each correct answer lands with a little overshoot, and
 * turns orange with a "N IN A ROW" tag once the learner is on a run. The run
 * state is the cheapest motivational device in the whole app.
 */
export function ProgressBar({ value, combo }: { value: number; combo: number }) {
  const reduce = useReducedMotion();
  const hot = combo >= 5;
  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <motion.div
        className={`fill${hot ? ' hot' : ''}`}
        initial={false}
        animate={{ width: `${Math.max(value * 100, value > 0 ? 6 : 0)}%` }}
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 17 }}
      />
    </div>
  );
}

/** The "5 IN A ROW" label rendered above the bar. */
export function ComboLabel({ combo }: { combo: number }) {
  return (
    <AnimatePresence>
      {combo >= 5 && (
        <motion.div
          key={combo}
          initial={{ opacity: 0, y: 8, scale: 0.7 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ type: 'spring', stiffness: 500, damping: 20 }}
          style={{
            position: 'absolute', left: 0, right: 0, top: 2, textAlign: 'center',
            color: 'var(--orange)', fontSize: 12, fontWeight: 900, letterSpacing: 1, pointerEvents: 'none',
          }}
        >
          {combo} IN A ROW
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------------------
// Animated number
// ---------------------------------------------------------------------------

/** Counts up to `to`. Used for XP and accuracy on the complete screen. */
export function CountUp({ to, duration = 0.9, delay = 0, suffix = '' }: { to: number; duration?: number; delay?: number; suffix?: string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? to : 0);
  const text = useTransform(mv, (v) => `${Math.round(v)}${suffix}`);
  useEffect(() => {
    if (reduce) {
      mv.set(to);
      return;
    }
    const controls = animate(mv, to, { duration, delay, ease: [0.2, 0.8, 0.2, 1] });
    return () => controls.stop();
  }, [to, duration, delay, reduce, mv]);
  return <motion.span>{text}</motion.span>;
}

// ---------------------------------------------------------------------------
// Code viewer
// ---------------------------------------------------------------------------

export function CodeView({
  block,
  onLineTap,
  lineState,
}: {
  block: CodeBlock;
  /** When set, lines are tappable (hotspot exercises). */
  onLineTap?: (line: number) => void;
  lineState?: (line: number) => 'selected' | 'correct' | 'wrong' | undefined;
}) {
  const lines = block.source.split('\n');
  const hl = new Set(block.highlight ?? []);
  return (
    <pre className="code" aria-label="Code">
      {lines.map((line, i) => {
        const n = i + 1;
        const state = lineState?.(n);
        const tokens = block.language === 'python' ? highlightPython(line) : [{ text: line }];
        const content = (
          <>
            <span className="n">{n}</span>
            <span className="src">
              {tokens.map((t, j) => (
                <span key={j} className={t.cls}>{t.text}</span>
              ))}
              {line === '' ? ' ' : null}
            </span>
          </>
        );
        if (!onLineTap) {
          return <div key={n} className={`ln${hl.has(n) ? ' hl' : ''}`}>{content}</div>;
        }
        const bg =
          state === 'selected' ? 'var(--blue-light)' : state === 'correct' ? 'var(--green-light)' : state === 'wrong' ? 'var(--red-light)' : undefined;
        const edge =
          state === 'selected' ? 'var(--blue)' : state === 'correct' ? 'var(--green)' : state === 'wrong' ? 'var(--red)' : 'transparent';
        return (
          <motion.button
            key={n}
            type="button"
            className="ln"
            whileTap={{ scale: 0.99 }}
            onClick={() => onLineTap(n)}
            disabled={line.trim() === ''}
            style={{ width: '100%', textAlign: 'left', background: bg, boxShadow: `inset 4px 0 0 ${edge}`, font: 'inherit', fontWeight: 500 }}
            aria-pressed={state === 'selected'}
            aria-label={`Line ${n}: ${line.trim() || 'blank'}`}
          >
            {content}
          </motion.button>
        );
      })}
    </pre>
  );
}

// ---------------------------------------------------------------------------
// Bottom sheet
// ---------------------------------------------------------------------------

export function Sheet({ open, onClose, children, label }: { open: boolean; onClose?: () => void; children: ReactNode; label: string }) {
  useEffect(() => {
    if (!open || !onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} role="presentation">
          <motion.div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------------------
// Hearts readout with a break animation on loss
// ---------------------------------------------------------------------------

export function HeartCount({ count, unlimited }: { count: number; unlimited: boolean }) {
  // Only animate a break when hearts actually go down, never on first render.
  const prev = useRef(count);
  const [breaks, setBreaks] = useState(0);
  useEffect(() => {
    if (count < prev.current) setBreaks((b) => b + 1);
    prev.current = count;
  }, [count]);
  return (
    <div className="stat hearts" aria-label={unlimited ? 'Unlimited hearts' : `${count} hearts`} style={{ position: 'relative' }}>
      <motion.span
        key={breaks}
        initial={breaks ? { scale: 1.6, rotate: -12 } : false}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 12 }}
        style={{ display: 'inline-flex' }}
      >
        <Icon name="heart" size={26} />
      </motion.span>
      {unlimited ? <Icon name="infinity" size={22} /> : <span>{count}</span>}
      <AnimatePresence>
        {breaks > 0 && (
          <motion.span
            key={`ghost-${breaks}`}
            initial={{ opacity: 0.9, y: 0, scale: 1, rotate: 0 }}
            animate={{ opacity: 0, y: 30, scale: 0.6, rotate: 25 }}
            transition={{ duration: 0.7 }}
            style={{ position: 'absolute', left: 8, pointerEvents: 'none' }}
          >
            <Icon name="heart" size={18} />
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
