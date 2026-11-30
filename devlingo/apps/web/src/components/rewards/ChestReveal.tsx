/**
 * The full-screen chest moment: a chest in its rarity's colour, three taps
 * that may upgrade it (common → rare → epic), then "Tap to open!", a burst,
 * and the reward revealed.
 *
 * The rolls are made here with the core rules; the caller applies the
 * reward to the learner in `onDone`.
 */

import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { createRng, rollChestReward, rollUpgrade, UPGRADE_CHANCES, type ChestReward, type Rarity } from '@devlingo/core';
import { sfx } from '../../lib/sound';
import { haptic } from '../../lib/haptics';
import { RewardReveal } from './RewardReveal';

const SCENE: Record<Rarity, { bg: string; label: string; labelColor: string }> = {
  common: { bg: '#1d1838', label: 'Common', labelColor: '#ffb547' },
  rare: { bg: '#2a9df4', label: 'Rare', labelColor: '#ffffff' },
  epic: { bg: '#7c3aed', label: 'Epic', labelColor: '#ffffff' },
};

/** The chance dots take the chest's colour, like everything else in the scene. */
const CHANCE_COLOR: Record<Rarity, string> = { common: '#e08a32', rare: '#1f7fe0', epic: '#8a3ffc' };

export function ChestReveal({
  start,
  totalXp,
  onDone,
}: {
  start: Rarity;
  /** The learner's XP before this reward, for the rolling counter. */
  totalXp: number;
  onDone(reward: ChestReward): void;
}): ReactElement {
  const reduce = useReducedMotion() ?? false;
  const rng = useMemo(() => createRng((Date.now() ^ 0x5eed) >>> 0), []);
  const [rarity, setRarity] = useState<Rarity>(start);
  const [chances, setChances] = useState(start === 'epic' ? 0 : UPGRADE_CHANCES);
  const [phase, setPhase] = useState<'upgrade' | 'opening' | 'reward'>('upgrade');
  const [reward, setReward] = useState<ChestReward | null>(null);
  const [swoosh, setSwoosh] = useState(0);
  const [burst, setBurst] = useState(0);
  const busy = useRef(false);
  const chest = useAnimationControls();

  // Idle bob while waiting for a tap.
  useEffect(() => {
    if (reduce || phase !== 'upgrade' || busy.current) return;
    void chest.start({ y: [0, -8, 0], rotate: 0, scale: 1, transition: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } });
  }, [phase, rarity, chances, chest, reduce]);

  const tap = async () => {
    if (busy.current) return;
    busy.current = true;
    if (phase === 'upgrade' && chances > 0) {
      sfx.chestTap();
      haptic.tap();
      setSwoosh((n) => n + 1);
      await chest.start({
        rotate: [0, -11, 9, -6, 3, 0],
        scaleY: [1, 0.9, 1.08, 0.97, 1],
        scaleX: [1, 1.08, 0.94, 1.02, 1],
        y: 0,
        transition: { duration: reduce ? 0 : 0.45 },
      });
      const next = rollUpgrade(rarity, rng);
      if (next !== rarity) {
        sfx.chestUpgrade();
        haptic.success();
        setBurst((n) => n + 1);
        setRarity(next);
      }
      // Reaching epic ends the game: there is nothing left to win.
      setChances(next === 'epic' ? 0 : chances - 1);
      busy.current = false;
      return;
    }
    if (phase === 'upgrade') {
      // Tap to open.
      setPhase('opening');
      sfx.chestOpen();
      haptic.reward();
      await chest.start({ scale: [1, 1.16, 1.24], y: -10, transition: { duration: reduce ? 0 : 0.42, ease: 'easeOut' } });
      setReward(rollChestReward(rarity, rng));
      window.setTimeout(() => setPhase('reward'), reduce ? 0 : 380);
    }
  };

  const scene = SCENE[rarity];
  const line =
    chances === UPGRADE_CHANCES ? 'Tap for a chance to upgrade!'
    : chances > 0 ? `${chances} chance${chances > 1 ? 's' : ''} left!`
    : 'Tap to open!';

  // Portalled to <body>: a transformed ancestor (path nodes animate) would
  // otherwise trap a fixed-position overlay inside itself.
  return createPortal(
    <motion.div
      className="chest-scene"
      role="dialog"
      aria-modal="true"
      aria-label={`${scene.label} chest`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, backgroundColor: phase === 'reward' ? '#120e24' : scene.bg }}
      transition={{ duration: 0.35 }}
      onClick={() => phase !== 'reward' && void tap()}
    >
      <AnimatePresence mode="wait">
        {phase !== 'reward' ? (
          <motion.div key="chest" className="chest-stage" exit={{ opacity: 0, transition: { duration: 0.25 } }}>
            <motion.div
              key={rarity}
              className="chest-rarity"
              style={{ color: scene.labelColor }}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: phase === 'opening' ? 0 : 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 18 }}
            >
              {scene.label}
            </motion.div>

            <div className="chest-wrap">
              <Twinkles rarity={rarity} />
              {/* A ring of light whips round the chest on each tap. */}
              <AnimatePresence>
                {swoosh > 0 && !reduce && (
                  <motion.svg key={swoosh} className="chest-swoosh" viewBox="0 0 200 120" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.55, delay: 0.2 }}>
                    <motion.ellipse
                      cx="100" cy="64" rx="92" ry="34" fill="none"
                      stroke={rarity === 'common' ? '#ffd36e' : '#ffffff'} strokeWidth="6" strokeLinecap="round"
                      initial={{ pathLength: 0, rotate: -18 }}
                      animate={{ pathLength: 0.7, rotate: 12 }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                    />
                  </motion.svg>
                )}
              </AnimatePresence>
              {phase === 'opening' && <motion.div className="chest-glow" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1.6 }} transition={{ duration: 0.4 }} />}
              <motion.div animate={chest} style={{ originY: 1 }}>
                <ChestArt rarity={rarity} open={phase === 'opening'} />
              </motion.div>
              <AnimatePresence>{burst > 0 && !reduce && <UpgradeBurst key={burst} />}</AnimatePresence>
            </div>

            <div className="chest-chances" aria-hidden>
              {Array.from({ length: UPGRADE_CHANCES }, (_, i) => {
                const used = i < UPGRADE_CHANCES - chances;
                const current = i === UPGRADE_CHANCES - chances && chances > 0;
                return (
                  <motion.span
                    key={i}
                    className={`chance${used ? ' used' : ''}${current ? ' current' : ''}`}
                    style={{ ['--chance' as string]: CHANCE_COLOR[rarity] }}
                    animate={current && !reduce ? { y: [0, -3, 0] } : {}}
                    transition={{ duration: 0.9, repeat: Infinity }}
                  >
                    {current ? '↑' : ''}
                  </motion.span>
                );
              })}
            </div>
            <motion.p key={line} className="chest-line" initial={{ opacity: 0, y: 6 }} animate={{ opacity: phase === 'opening' ? 0 : 1, y: 0 }}>
              {line}
            </motion.p>
          </motion.div>
        ) : (
          reward && <RewardReveal key="reward" reward={reward} totalXp={totalXp} onContinue={() => onDone(reward)} />
        )}
      </AnimatePresence>
      {/* White flash as the lid bursts. */}
      <AnimatePresence>
        {phase === 'opening' && !reduce && (
          <motion.div className="chest-flash" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.85, 0] }} transition={{ duration: 0.6, times: [0, 0.35, 1] }} />
        )}
      </AnimatePresence>
    </motion.div>,
    document.body,
  );
}

/**
 * Original chest art: a domed trunk with metal bands and a bolt clasp,
 * coloured by rarity. A dark outline keeps it readable on any background;
 * opened, the lid lifts and tips back to show a glowing inside.
 */
export function ChestArt({ rarity, open = false, size = 190 }: { rarity: Rarity; open?: boolean; size?: number }) {
  const c =
    rarity === 'common'
      ? { body: '#e08a32', top: '#f0a24c', dark: '#8a4510', band: '#f7d2a1', bandDark: '#c98d4c', clasp: '#fff4e3', ink: '#a85a17' }
      : rarity === 'rare'
        ? { body: '#1f7fe0', top: '#3d97f0', dark: '#0b3f86', band: '#ffd23f', bandDark: '#d9a400', clasp: '#ffffff', ink: '#145bb0' }
        : { body: '#8a3ffc', top: '#a565ff', dark: '#3b1385', band: '#ffd23f', bandDark: '#d9a400', clasp: '#ffffff', ink: '#5b21b6' };
  const id = `chest-${rarity}`;
  return (
    <svg width={size} height={size * 0.95} viewBox="0 -28 200 190" aria-hidden style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id={`${id}-lid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.top} />
          <stop offset="1" stopColor={c.body} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.6" r="0.6">
          <stop offset="0" stopColor="#fffbe6" />
          <stop offset="0.5" stopColor="#ffd95a" />
          <stop offset="1" stopColor="#ff9f1a" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="154" rx="80" ry="9" fill="rgba(0,0,0,0.25)" />

      {/* inside, seen once the lid lifts */}
      {open && <path d="M28 72 Q28 58 44 58 H156 Q172 58 172 72 V84 H28 Z" fill={`url(#${id}-glow)`} stroke={c.dark} strokeWidth="5" />}

      {/* base */}
      <rect x="24" y="70" width="152" height="78" rx="16" fill={c.body} stroke={c.dark} strokeWidth="5" />
      <rect x="30" y="128" width="140" height="14" rx="7" fill="rgba(0,0,0,0.14)" />
      <rect x="54" y="72" width="18" height="74" fill={c.band} stroke={c.bandDark} strokeWidth="3" />
      <rect x="128" y="72" width="18" height="74" fill={c.band} stroke={c.bandDark} strokeWidth="3" />

      {/* lid: lifts and tips back when opened */}
      <motion.g
        initial={false}
        animate={open ? { y: -34, rotate: -14 } : { y: 0, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 13 }}
        style={{ originX: 0.5, originY: 1, transformBox: 'fill-box' }}
      >
        <path d="M20 76 Q20 26 100 24 Q180 26 180 76 Z" fill={`url(#${id}-lid)`} stroke={c.dark} strokeWidth="5" strokeLinejoin="round" />
        <path d="M38 48 Q60 34 98 32" stroke="rgba(255,255,255,0.45)" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M54 29 Q54 27 56 27 H70 Q72 27 72 29 V76 H54 Z" fill={c.band} stroke={c.bandDark} strokeWidth="3" />
        <path d="M128 29 Q128 27 130 27 H144 Q146 27 146 29 V76 H128 Z" fill={c.band} stroke={c.bandDark} strokeWidth="3" />
        <rect x="16" y="66" width="168" height="16" rx="8" fill={c.band} stroke={c.dark} strokeWidth="4" />
      </motion.g>

      {/* clasp with a bolt, on the base so it stays put */}
      <rect x="80" y="64" width="40" height="44" rx="12" fill={c.clasp} stroke={c.dark} strokeWidth="4" />
      <path d="M103 71 L90 89 L99 89 L95 101 L110 82 L101 82 Z" fill={c.ink} />
    </svg>
  );
}

/** Four-point stars twinkling around the chest. */
function Twinkles({ rarity }: { rarity: Rarity }) {
  const reduce = useReducedMotion();
  const color = rarity === 'common' ? '#ffd36e' : '#ffffff';
  const spots = [
    { x: '8%', y: '22%', s: 18, d: 0 }, { x: '86%', y: '16%', s: 14, d: 0.5 }, { x: '92%', y: '62%', s: 20, d: 1.1 },
    { x: '4%', y: '70%', s: 12, d: 0.8 }, { x: '72%', y: '88%', s: 16, d: 1.5 }, { x: '24%', y: '92%', s: 10, d: 0.3 },
  ];
  return (
    <>
      {spots.map((p, i) => (
        <motion.svg
          key={i}
          viewBox="-10 -10 20 20"
          width={p.s}
          height={p.s}
          style={{ position: 'absolute', left: p.x, top: p.y }}
          animate={reduce ? { opacity: 0.7 } : { opacity: [0, 1, 0], scale: [0.4, 1, 0.4], rotate: [0, 45, 90] }}
          transition={{ duration: 1.8, repeat: Infinity, delay: p.d }}
        >
          <path d="M0 -9 L2 -2 L9 0 L2 2 L0 9 L-2 2 L-9 0 L-2 -2 Z" fill={color} />
        </motion.svg>
      ))}
    </>
  );
}

/** Sparks flying outward when the chest upgrades. */
function UpgradeBurst() {
  return (
    <>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="chest-spark"
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(a) * 130, y: Math.sin(a) * 100, opacity: 0, scale: 0.3 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          />
        );
      })}
    </>
  );
}
