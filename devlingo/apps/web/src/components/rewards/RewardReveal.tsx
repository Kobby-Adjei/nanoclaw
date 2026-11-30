import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { ChestReward } from '@devlingo/core';
import { sfx } from '../../lib/sound';
import { haptic } from '../../lib/haptics';
import { RollingNumber } from '../ui/primitives';
import { Icon } from '../ui/Icon';

/** What came out of the chest, shown with its own little performance. */
export function RewardReveal({ reward, totalXp, onContinue }: { reward: ChestReward; totalXp: number; onContinue(): void }): ReactElement {
  return reward.kind === 'boost' ? (
    <BoostReveal multiplier={reward.multiplier} minutes={reward.minutes} onContinue={onContinue} />
  ) : (
    <XpReveal amount={reward.amount} totalXp={totalXp} onContinue={onContinue} />
  );
}

/**
 * An XP boost: bubbles of light flood the screen in violet, a potion drops in,
 * and bolts drift up behind the multiplier.
 */
function BoostReveal({ multiplier, minutes, onContinue }: { multiplier: number; minutes: number; onContinue(): void }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    sfx.boost();
    haptic.reward();
  }, []);
  const flood = [
    { x: '30%', y: '40%', d: 0 }, { x: '85%', y: '20%', d: 0.06 }, { x: '70%', y: '90%', d: 0.12 },
    { x: '10%', y: '85%', d: 0.18 }, { x: '55%', y: '60%', d: 0.24 },
  ];
  const drift = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ x: (i * 37) % 100, size: 34 + ((i * 23) % 46), d: i * 0.55 })), []);
  return (
    <motion.div className="reward-scene boost" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={(e) => e.stopPropagation()}>
      {!reduce && flood.map((b, i) => (
        <motion.span key={i} className="flood" style={{ left: b.x, top: b.y }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.55, delay: b.d, ease: [0.2, 0.7, 0.3, 1] }} />
      ))}
      {!reduce && drift.map((b, i) => (
        <motion.span
          key={`d${i}`}
          className="drift"
          style={{ left: `${b.x}%`, width: b.size, height: b.size }}
          initial={{ y: '110vh', opacity: 0 }}
          animate={{ y: '-20vh', opacity: [0, 0.7, 0.7, 0] }}
          transition={{ duration: 7, delay: 0.6 + b.d, repeat: Infinity, ease: 'linear' }}
        >
          <Icon name="bolt" size={b.size * 0.5} color="rgba(255,255,255,0.55)" />
        </motion.span>
      ))}
      <div className="reward-body">
        <motion.div initial={{ y: -60, opacity: 0, rotate: -12 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.35 }}>
          <Potion />
        </motion.div>
        <motion.div className="reward-big" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 15, delay: 0.55 }}>
          ×{multiplier}
        </motion.div>
        <motion.p className="reward-text" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }}>
          XP boost! Every lesson earns {Math.round((multiplier - 1) * 100)}% more XP for the next <b className="gold">{minutes} minutes</b>.
        </motion.p>
      </div>
      <motion.button type="button" className="btn block reward-btn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} onClick={onContinue}>
        Continue
      </motion.button>
    </motion.div>
  );
}

/** A glass vial of glowing liquid with a bolt on it. */
function Potion() {
  const reduce = useReducedMotion();
  return (
    <svg width="96" height="150" viewBox="0 0 96 150" aria-hidden>
      <defs>
        <linearGradient id="potion-liquid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e3a6ff" />
          <stop offset="1" stopColor="#a63cff" />
        </linearGradient>
      </defs>
      <rect x="24" y="6" width="48" height="16" rx="6" fill="#f3e8ff" />
      <path d="M30 22 H66 V118 A18 18 0 0 1 30 118 Z" fill="rgba(255,255,255,0.22)" stroke="#f3e8ff" strokeWidth="5" />
      <path d="M33 66 H63 V117 A15 15 0 0 1 33 117 Z" fill="url(#potion-liquid)" />
      <path d="M52 76 L42 94 L49 94 L45 108 L57 89 L50 89 Z" fill="#ffffff" opacity="0.9" />
      {!reduce && [0, 1, 2].map((i) => (
        <motion.circle
          key={i}
          cx={40 + i * 8}
          r={2.6}
          fill="#ffffff"
          initial={{ cy: 116, opacity: 0 }}
          animate={{ cy: [116, 70], opacity: [0, 0.9, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.5 }}
        />
      ))}
      <rect x="36" y="28" width="6" height="34" rx="3" fill="rgba(255,255,255,0.55)" />
    </svg>
  );
}

/** Bonus XP: bolt-crystals tumble down and settle into a heap while the total rolls up. */
function XpReveal({ amount, totalXp, onContinue }: { amount: number; totalXp: number; onContinue(): void }) {
  const reduce = useReducedMotion();
  // The total only rolls up once the heap has landed: payoff after the show.
  const [counted, setCounted] = useState(reduce ? totalXp + amount : totalXp);
  useEffect(() => {
    sfx.bits();
    haptic.reward();
    if (reduce) return;
    const t = window.setTimeout(() => setCounted(totalXp + amount), 1500);
    return () => window.clearTimeout(t);
  }, [reduce, totalXp, amount]);
  // A heap: rows getting narrower towards the top.
  const pile = useMemo(() => {
    const out: Array<{ x: number; y: number; r: number; d: number }> = [];
    const rows = [6, 5, 4, 3, 2, 1];
    let k = 0;
    rows.forEach((n, row) => {
      for (let i = 0; i < n; i++) {
        out.push({ x: (i - (n - 1) / 2) * 30 + (row % 2 ? 4 : -4), y: -row * 22, r: ((k * 47) % 40) - 20, d: 0.25 + k * 0.045 });
        k++;
      }
    });
    return out;
  }, []);
  return (
    <motion.div className="reward-scene xp" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={(e) => e.stopPropagation()}>
      <div className="reward-counter">
        <Icon name="bolt" size={22} />
        <RollingNumber value={counted} color="var(--gold)" />
      </div>
      <div className="reward-body">
        <motion.div className="reward-big xp-label" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 480, damping: 14, delay: reduce ? 0 : 0.25 + pile.length * 0.045 }}>
          +{amount} XP
        </motion.div>
        <div className="xp-heap">
          <motion.span className="xp-shadow" initial={{ scaleX: 0.2, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }} transition={{ duration: 0.9, delay: 0.2 }} />
          {pile.map((g, i) => (
            <motion.span
              key={i}
              className="xp-gem"
              initial={reduce ? false : { x: g.x * 0.3, y: -320 - (i % 5) * 40, rotate: g.r * 3, opacity: 0 }}
              animate={{ x: g.x, y: g.y, rotate: g.r, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 17, delay: g.d }}
            >
              <svg viewBox="0 0 30 30" width="30" height="30" aria-hidden>
                <path d="M15 1 L28 8.5 V21.5 L15 29 L2 21.5 V8.5 Z" fill={i % 3 ? '#ffbe2e' : '#ffd36e'} stroke="#e0960a" strokeWidth="1.5" />
                <path d="M15 1 L28 8.5 L15 15 L2 8.5 Z" fill="rgba(255,255,255,0.35)" />
              </svg>
            </motion.span>
          ))}
        </div>
      </div>
      <motion.button type="button" className="btn block reward-btn yellow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.6 + pile.length * 0.045 }} onClick={onContinue}>
        Continue
      </motion.button>
    </motion.div>
  );
}
