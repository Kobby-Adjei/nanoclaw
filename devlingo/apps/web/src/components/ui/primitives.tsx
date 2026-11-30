import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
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

/** "COMBO ×3" above the bar: from the second right answer in a row, so a streak is felt early. */
export function ComboLabel({ combo }: { combo: number }) {
  return (
    <AnimatePresence>
      {combo >= 2 && (
        <motion.div
          key={combo}
          initial={{ opacity: 0, y: 8, scale: 0.7 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ type: 'spring', stiffness: 500, damping: 20 }}
          style={{
            position: 'absolute', left: 0, right: 0, top: 2, textAlign: 'center',
            color: 'var(--ember-text)', fontSize: 12, fontWeight: 900, letterSpacing: 1, pointerEvents: 'none',
          }}
        >
          COMBO ×{combo}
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
            {/* A wrapped line hangs two columns past its own indentation, so
                Python blocks still read correctly when a long line wraps. */}
            <span className="src" style={{ '--hang': `${(line.match(/^ */)?.[0].length ?? 0) + 2}ch` } as CSSProperties}>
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
          // Translucent, so the dark code block's text stays readable underneath.
          state === 'selected' ? 'rgba(143, 117, 255, 0.28)' : state === 'correct' ? 'rgba(16, 201, 138, 0.26)' : state === 'wrong' ? 'rgba(255, 77, 106, 0.26)' : undefined;
        const edge =
          state === 'selected' ? 'var(--brand)' : state === 'correct' ? 'var(--ok)' : state === 'wrong' ? 'var(--bad)' : 'transparent';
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
  // Drawn at the top of the page, not inside whatever opened it: a sheet opened
  // from the sticky header would otherwise sit in the header's layer, under the
  // bottom navigation.
  return createPortal(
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
    </AnimatePresence>,
    document.body,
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

// ---------------------------------------------------------------------------
// Sparkle burst
// ---------------------------------------------------------------------------

const SPARK_COLORS = ['var(--ok)', 'var(--gold)', 'var(--brand)', 'var(--sky)'];

/**
 * A ring of particles that shoots outward from the centre of its parent once,
 * on mount. Placed behind the checkmark on a correct answer.
 */
export function SparkBurst({ count = 12, radius = 46 }: { count?: number; radius?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <span aria-hidden style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, pointerEvents: 'none' }}>
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 2 ? 0.2 : 0);
        const dist = radius * (i % 2 ? 0.75 : 1);
        const star = i % 3 === 0;
        return (
          <motion.span
            key={i}
            initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
            animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, scale: [0.4, 1.1, 0], opacity: [1, 1, 0] }}
            transition={{ duration: 0.65, ease: [0.15, 0.8, 0.3, 1], delay: 0.08 }}
            style={{
              position: 'absolute', left: star ? -6 : -4, top: star ? -6 : -4,
              width: star ? 12 : 8, height: star ? 12 : 8,
              borderRadius: star ? 0 : '50%',
              background: SPARK_COLORS[i % SPARK_COLORS.length],
              clipPath: star ? 'polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%)' : undefined,
            }}
          />
        );
      })}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Rolling number with a floating delta, for XP in the top bar
// ---------------------------------------------------------------------------

/**
 * Shows `value`; when it goes up, counts up to the new value and floats a
 * "+N" chip away. First render shows the value statically.
 */
export function RollingNumber({ value, color }: { value: number; color: string }) {
  const reduce = useReducedMotion();
  const prev = useRef(value);
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => String(Math.round(v)));
  const [delta, setDelta] = useState<{ n: number; key: number } | null>(null);
  useEffect(() => {
    const diff = value - prev.current;
    prev.current = value;
    if (diff <= 0 || reduce) {
      mv.set(value);
      return;
    }
    setDelta({ n: diff, key: Date.now() });
    const c = animate(mv, value, { duration: 0.9, ease: [0.2, 0.8, 0.2, 1], delay: 0.25 });
    return () => c.stop();
  }, [value, reduce, mv]);
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      <motion.span>{text}</motion.span>
      <AnimatePresence>
        {delta && (
          <motion.span
            key={delta.key}
            initial={{ opacity: 0, y: 4, scale: 0.6 }}
            animate={{ opacity: [0, 1, 1, 0], y: [4, -10, -16, -26], scale: [0.6, 1.1, 1, 0.9] }}
            transition={{ duration: 1.6, times: [0, 0.2, 0.7, 1] }}
            onAnimationComplete={() => setDelta(null)}
            style={{ position: 'absolute', left: '100%', top: -6, marginLeft: 4, color, fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', pointerEvents: 'none' }}
          >
            +{delta.n}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
