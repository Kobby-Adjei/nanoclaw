import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { Flow } from '@devlingo/core';
import { sfx } from '../../lib/sound';

/** How long one message takes to travel, and the pause before the next. */
const TRAVEL = 0.55;
const GAP = 0.45;

/**
 * An animated sequence diagram. Actors sit across the top with a lifeline
 * under each; messages travel between them one at a time, each a line that
 * draws itself with a dot riding along it, so you can follow a request
 * through the system. Steps marked `together` leave at the same moment.
 */
export function FlowView({ flow, compact = false }: { flow: Flow; compact?: boolean }): ReactElement {
  const reduce = useReducedMotion() ?? false;
  const n = flow.actors.length;
  const col = new Map(flow.actors.map((a, i) => [a.id, ((i + 0.5) / n) * 100]));

  // Which step each row belongs to in time: together-steps share their predecessor's slot.
  const slots: number[] = [];
  flow.steps.forEach((s, i) => slots.push(i === 0 ? 0 : s.together ? slots[i - 1]! : slots[i - 1]! + 1));
  const lastSlot = slots.at(-1) ?? 0;

  const [shown, setShown] = useState(reduce ? lastSlot + 1 : 0);
  const [run, setRun] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (reduce) {
      setShown(lastSlot + 1);
      return;
    }
    setShown(0);
    const ids: number[] = [];
    for (let s = 0; s <= lastSlot; s++) {
      ids.push(window.setTimeout(() => setShown(s + 1), 350 + s * (TRAVEL + GAP) * 1000));
    }
    timers.current = ids;
    return () => ids.forEach((t) => window.clearTimeout(t));
  }, [run, reduce, lastSlot]);

  const done = shown > lastSlot;
  const rowH = compact ? 40 : 44;

  return (
    <div className={`flow${compact ? ' compact' : ''}`} role="img" aria-label={describe(flow)}>
      <div className="flow-actors" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {flow.actors.map((a) => (
          <div key={a.id} className="flow-actor">
            <span className="flow-icon" aria-hidden>{a.icon}</span>
            <span className="flow-name">{a.label}</span>
          </div>
        ))}
      </div>

      <div className="flow-steps" style={{ height: flow.steps.length * rowH + 6 }}>
        {/* Lifelines */}
        {flow.actors.map((a) => (
          <div key={a.id} className="flow-life" style={{ left: `${col.get(a.id)}%` }} />
        ))}

        {flow.steps.map((s, i) => {
          const visible = slots[i]! < shown;
          const from = col.get(s.from)!;
          const to = col.get(s.to)!;
          const tone = s.tone === 'ok' ? 'var(--ok)' : s.tone === 'bad' ? 'var(--bad)' : 'var(--brand)';
          const top = i * rowH;
          const travel = reduce ? { duration: 0 } : { duration: TRAVEL, ease: [0.3, 0.7, 0.4, 1] as const };

          if (s.from === s.to) {
            // Something an actor does on its own: a note on its lifeline.
            return (
              <AnimatePresence key={`${run}:${i}`}>
                {visible && (
                  <motion.div
                    className="flow-note"
                    style={{ left: clampX(from), top: top + rowH / 2, borderColor: tone, color: tone }}
                    initial={{ opacity: 0, scale: 0.6, x: '-50%', y: '-50%' }}
                    animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%' }}
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 22 }}
                  >
                    <span aria-hidden>⟳</span> {s.label}
                  </motion.div>
                )}
              </AnimatePresence>
            );
          }

          const left = Math.min(from, to);
          const width = Math.abs(to - from);
          const rightward = to > from;
          return (
            <AnimatePresence key={`${run}:${i}`}>
              {visible && (
                <div className="flow-msg" style={{ top, height: rowH }}>
                  <motion.span
                    className="flow-label"
                    style={{ left: clampX(left + width / 2), maxWidth: `max(124px, ${width}%)`, color: s.tone ? tone : undefined }}
                    initial={{ opacity: 0, y: 4, x: '-50%' }}
                    animate={{ opacity: 1, y: 0, x: '-50%' }}
                    transition={reduce ? { duration: 0 } : { delay: TRAVEL * 0.35, duration: 0.25 }}
                  >
                    {s.label}
                  </motion.span>
                  <motion.span
                    className="flow-line"
                    style={{ left: `${left}%`, width: `${width}%`, background: tone, transformOrigin: rightward ? 'left' : 'right' }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={travel}
                  />
                  <motion.span
                    className={`flow-head ${rightward ? 'right' : 'left'}`}
                    style={{ left: `${to}%`, '--c': tone } as CSSProperties}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={reduce ? { duration: 0 } : { delay: TRAVEL * 0.85, duration: 0.1 }}
                  />
                  {!reduce && (
                    <motion.span
                      className="flow-packet"
                      style={{ background: tone }}
                      initial={{ left: `${from}%`, opacity: 1 }}
                      animate={{ left: `${to}%`, opacity: [1, 1, 0] }}
                      transition={{ duration: TRAVEL, ease: [0.3, 0.7, 0.4, 1], opacity: { duration: TRAVEL + 0.15, times: [0, 0.8, 1] } }}
                      onAnimationComplete={() => s.tone && (s.tone === 'ok' ? sfx.place() : sfx.remove())}
                    />
                  )}
                </div>
              )}
            </AnimatePresence>
          );
        })}
      </div>

      <div className="flow-foot">
        {flow.caption ? <span className="flow-caption">{flow.caption}</span> : <span />}
        {!reduce && (
          <button
            type="button"
            className="flow-replay"
            disabled={!done}
            onClick={() => {
              sfx.tap();
              // Clear in the same render as the restart, so the old arrows never flash.
              setShown(0);
              setRun((r) => r + 1);
            }}
          >
            ↻ Replay
          </button>
        )}
      </div>
    </div>
  );
}

/** Keep a centred label inside the panel, however close to the edge its actor is. */
function clampX(percent: number): string {
  return `clamp(62px, ${percent}%, calc(100% - 62px))`;
}

/** The same diagram as words, for screen readers. */
function describe(flow: Flow): string {
  const name = new Map(flow.actors.map((a) => [a.id, a.label]));
  return flow.steps
    .map((s) => (s.from === s.to ? `${name.get(s.from)}: ${s.label}` : `${name.get(s.from)} to ${name.get(s.to)}: ${s.label}`))
    .join('. ');
}
