import { useEffect, type ReactElement } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { questChestRarity, type Quest } from '@devlingo/core';
import { sfx } from '../../lib/sound';
import { haptic } from '../../lib/haptics';
import { ChestArt } from './ChestReveal';

const ROW_GAP = 0.55; // seconds between rows starting to fill
const FILL = 0.5;

/**
 * Today's quests after a lesson: each bar fills from where it was to where it
 * is now, one row after another. A quest that just reached its goal lights up
 * with a shine sweep and a chime.
 */
export function QuestUpdate({ before, after, completedIds }: { before: Quest[]; after: Quest[]; completedIds: string[] }): ReactElement {
  const reduce = useReducedMotion() ?? false;
  const prev = new Map(before.map((q) => [q.id, q]));
  const rows = after.map((q, i) => {
    const old = prev.get(q.id);
    const from = old && old.issuedDate === q.issuedDate ? Math.min(old.progress, q.target) : 0;
    const to = Math.min(q.progress, q.target);
    return { q, from, to, done: completedIds.includes(q.id), delay: 0.35 + i * ROW_GAP };
  });

  // Sounds follow the animation: a rising tick as each bar fills, a chime when one completes.
  useEffect(() => {
    if (reduce) return;
    const timers: number[] = [];
    rows.forEach((r) => {
      if (r.to > r.from) timers.push(window.setTimeout(() => sfx.barTick(r.to / r.q.target), r.delay * 1000));
      if (r.done) timers.push(window.setTimeout(() => { sfx.questDone(); haptic.success(); }, (r.delay + FILL) * 1000));
    });
    return () => timers.forEach((t) => window.clearTimeout(t));
    // Runs once per screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const n = completedIds.length;
  return (
    <motion.div className="stack quest-update" style={{ gap: 16, width: '100%', maxWidth: 440 }} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
      <motion.h1
        className="quest-title"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 16 }}
      >
        {n > 0 ? `${n} quest${n > 1 ? 's' : ''} complete!` : 'Quest progress'}
      </motion.h1>
      {rows.map(({ q, from, to, done, delay }) => (
        <motion.div
          key={q.id}
          className={`quest-row${done ? ' done' : ''}`}
          animate={done && !reduce ? { backgroundColor: ['rgba(0,0,0,0)', 'var(--surface-2)'] } : {}}
          transition={{ delay: delay + FILL, duration: 0.2 }}
        >
          {done && !reduce && (
            <motion.span className="quest-shine" initial={{ x: '-120%' }} animate={{ x: '220%' }} transition={{ delay: delay + FILL, duration: 0.9, ease: 'easeInOut' }} />
          )}
          <div className="stack" style={{ gap: 6, flex: 1, minWidth: 0 }}>
            <b className={done ? 'quest-name done' : 'quest-name'}>{q.description}</b>
            <div className="quest-bar">
              <motion.div
                className="quest-fill"
                initial={{ width: `${(from / q.target) * 100}%` }}
                animate={{ width: `${(to / q.target) * 100}%` }}
                transition={{ delay: reduce ? 0 : delay, duration: reduce ? 0 : FILL, ease: [0.3, 0.7, 0.4, 1] }}
              />
              <span className="quest-count">{to} / {q.target}</span>
            </div>
          </div>
          <motion.div
            className="quest-chest"
            animate={done && !reduce ? { scale: [1, 1.3, 1], rotate: [0, -10, 8, 0] } : {}}
            transition={{ delay: delay + FILL, duration: 0.5 }}
          >
            <ChestArt rarity={questChestRarity(q.xpReward)} size={46} />
          </motion.div>
        </motion.div>
      ))}
    </motion.div>
  );
}
