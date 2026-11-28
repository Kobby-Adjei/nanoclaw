/**
 * Bit -- the Devlingo mascot. An original character: a round byte-creature
 * with an antenna whose tip lights up when it is happy.
 *
 * The mascot exists to give feedback a face. A green banner says "correct";
 * a small creature jumping says it louder, and that is most of the difference
 * between a quiz and something that feels alive.
 */

import { motion, useReducedMotion, type TargetAndTransition } from 'framer-motion';
import { useEffect, useState, type ReactElement } from 'react';

export type Mood = 'idle' | 'happy' | 'cheer' | 'sad' | 'think' | 'wave';

// Brand violet, with a lighter belly and a mint antenna that lights up on success.
const BODY = '#7b5cff';
const BODY_SHADE = '#5a3ce0';
const BELLY = '#a996ff';

export function Mascot({ mood = 'idle', size = 120 }: { mood?: Mood; size?: number }): ReactElement {
  const reduce = useReducedMotion();
  const [blink, setBlink] = useState(false);

  // Blink at a slightly irregular interval so it reads as alive, not mechanical.
  useEffect(() => {
    if (reduce) return;
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 130);
        loop();
      }, 2200 + Math.random() * 2600);
    };
    loop();
    return () => window.clearTimeout(t);
  }, [reduce]);

  const body: TargetAndTransition = reduce
    ? {}
    : mood === 'cheer'
      ? { y: [0, -22, 0, -12, 0], rotate: [0, -6, 6, -3, 0], transition: { duration: 0.9, ease: 'easeOut' } }
      : mood === 'happy'
        ? { y: [0, -14, 0], scaleY: [1, 1.06, 0.96, 1], transition: { duration: 0.5 } }
        : mood === 'sad'
          ? { y: [0, 4, 4], rotate: [0, -4, -4], transition: { duration: 0.5 } }
          : mood === 'wave'
            ? { rotate: [0, -3, 3, 0], transition: { duration: 1.2, repeat: Infinity, ease: 'easeInOut' } }
            : { y: [0, -3, 0], transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } };

  const sad = mood === 'sad';
  const happy = mood === 'happy' || mood === 'cheer';
  const eyeH = blink ? 1.5 : sad ? 9 : 13;

  return (
    <motion.svg
      key={mood}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      animate={body}
      style={{ overflow: 'visible', display: 'block' }}
      aria-hidden
    >
      {/* Shadow on the ground */}
      <ellipse cx="60" cy="112" rx="30" ry="5" fill="rgba(0,0,0,0.10)" />

      {/* Antenna, with a tip that glows when happy */}
      <path d="M60 26 C60 18, 66 14, 70 10" stroke={BODY_SHADE} strokeWidth="4" fill="none" strokeLinecap="round" />
      <motion.circle
        cx="71"
        cy="9"
        r="6"
        fill={happy ? '#2ee6c0' : sad ? '#aaa6c6' : '#ffbe2e'}
        animate={reduce || !happy ? {} : { scale: [1, 1.5, 1], transition: { duration: 0.5, repeat: 2 } }}
      />

      {/* Arms: raised for cheer, down otherwise */}
      <motion.path
        d={mood === 'cheer' ? 'M24 62 L10 40' : mood === 'wave' ? 'M24 64 L8 50' : 'M24 70 L14 84'}
        stroke={BODY_SHADE} strokeWidth="9" strokeLinecap="round"
        animate={mood === 'wave' && !reduce ? { rotate: [0, 18, -4, 18, 0], transition: { duration: 1.2, repeat: Infinity } } : {}}
        style={{ transformOrigin: '24px 66px' }}
      />
      <path d={mood === 'cheer' ? 'M96 62 L110 40' : 'M96 70 L106 84'} stroke={BODY_SHADE} strokeWidth="9" strokeLinecap="round" />

      {/* Feet */}
      <rect x="38" y="96" width="16" height="12" rx="6" fill={BODY_SHADE} />
      <rect x="66" y="96" width="16" height="12" rx="6" fill={BODY_SHADE} />

      {/* Body: a soft rounded square, like a key cap */}
      <rect x="22" y="24" width="76" height="78" rx="30" fill={BODY_SHADE} />
      <rect x="22" y="20" width="76" height="76" rx="30" fill={BODY} />
      <ellipse cx="60" cy="74" rx="24" ry="16" fill={BELLY} />
      <path d="M34 34 Q40 28 50 28" stroke="rgba(255,255,255,0.5)" strokeWidth="5" strokeLinecap="round" fill="none" />

      {/* Binary "freckles" -- the one nod to what Bit is made of */}
      <text x="60" y="80" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="10" fontWeight="800" fill="#ffffff" opacity="0.55">
        1010
      </text>

      {/* Eyes */}
      {[46, 74].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy="52" rx="10" ry={blink ? 2 : 12} fill="#fff" />
          <ellipse cx={cx + (mood === 'think' ? 3 : 1)} cy={mood === 'think' ? 49 : 53} rx="5.5" ry={eyeH / 2} fill="#2b2b2b" />
          {!blink && <circle cx={cx + 3} cy="48" r="2" fill="#fff" />}
        </g>
      ))}

      {/* Brows tilt down for sad */}
      {sad && (
        <>
          <path d="M37 37 L53 41" stroke={BODY_SHADE} strokeWidth="4" strokeLinecap="round" />
          <path d="M83 37 L67 41" stroke={BODY_SHADE} strokeWidth="4" strokeLinecap="round" />
        </>
      )}

      {/* Mouth */}
      {happy ? (
        <path d="M50 66 Q60 78 70 66 Z" fill="#2b2b2b" />
      ) : sad ? (
        <path d="M52 71 Q60 64 68 71" stroke="#2b2b2b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      ) : mood === 'think' ? (
        <path d="M55 69 L66 67" stroke="#2b2b2b" strokeWidth="3.5" strokeLinecap="round" />
      ) : (
        <path d="M53 66 Q60 72 67 66" stroke="#2b2b2b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      )}

      {/* Cheeks */}
      <circle cx="34" cy="64" r="5" fill="#ff86d0" opacity={happy ? 0.55 : 0.25} />
      <circle cx="86" cy="64" r="5" fill="#ff86d0" opacity={happy ? 0.55 : 0.25} />
    </motion.svg>
  );
}
