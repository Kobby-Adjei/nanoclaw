/**
 * Bit -- the Devlingo mascot. An original character: a chubby little retro
 * computer whose face is drawn on its screen in glowing mint.
 *
 * A screen face is the whole trick. It makes Bit unmistakably a coding
 * companion, and it is more expressive than painted-on features: the eyes can
 * become ^ ^ when happy, slide across the glass to follow your finger, or
 * flatten into a blink.
 *
 * The character is rigged in layers, each animated separately:
 *
 *   shadow                 shrinks and fades while Bit is airborne
 *   root (y, rotate)       jumps, flips, slumps
 *     squash (scale)       squash and stretch, anchored at the feet
 *       antenna            lags behind the body, wobbles after landings
 *       arms               rotate from the shoulder
 *       shell + screen
 *         face (x, y)      the whole face looks toward the pointer
 *           eyes           blink independently of the look
 *
 * Every mood is a short performance built on the classic principles --
 * anticipation before a jump, stretch on the way up, squash on landing,
 * follow-through in the antenna -- and then settles into an idle loop.
 */

import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { useCallback, useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { sfx } from '../../lib/sound';
import { haptic } from '../../lib/haptics';

export type Mood = 'idle' | 'happy' | 'cheer' | 'sad' | 'think' | 'wave';

type Expression = 'open' | 'happy' | 'sad' | 'look' | 'surprised';

const SHELL = '#7b5cff';
const SHELL_LIGHT = '#a48fff';
const SHELL_DARK = '#4f30d6';
const SCREEN = '#16113a';
const GLOW = '#4af2c8';
const BLUSH = '#ff7ac8';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Which face each mood wears. */
const FACE: Record<Mood, Expression> = {
  idle: 'open',
  wave: 'open',
  happy: 'happy',
  cheer: 'happy',
  sad: 'sad',
  think: 'look',
};

export function Mascot({
  mood = 'idle',
  size = 120,
  interactive = true,
}: {
  mood?: Mood;
  size?: number;
  /** Tap to boing. Off where Bit is purely decorative. */
  interactive?: boolean;
}): ReactElement {
  const reduce = useReducedMotion() ?? false;
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const svgRef = useRef<SVGSVGElement>(null);

  const root = useAnimationControls();
  const squash = useAnimationControls();
  const shadow = useAnimationControls();
  const antenna = useAnimationControls();
  const armL = useAnimationControls();
  const armR = useAnimationControls();

  // The face drifts toward wherever the learner last pointed.
  const lookX = useSpring(0, { stiffness: 140, damping: 15 });
  const lookY = useSpring(0, { stiffness: 140, damping: 15 });

  const [face, setFace] = useState<Expression>(FACE[mood]);
  const [blink, setBlink] = useState(false);
  const [sparkles, setSparkles] = useState(0);
  const busy = useRef(false);

  // ------------------------------------------------------------------
  // Building blocks
  // ------------------------------------------------------------------

  /** Breathing, a gentle antenna sway and swinging arms: life when nothing is happening. */
  const idleLoop = useCallback(
    (m: Mood) => {
      if (reduce) return;
      void root.start({ y: 0, rotate: m === 'sad' ? -5 : 0, transition: { type: 'spring', stiffness: 160, damping: 14 } });
      void squash.start({
        scaleY: m === 'sad' ? [0.95, 0.97, 0.95] : [1, 1.03, 1],
        scaleX: m === 'sad' ? [1.04, 1.03, 1.04] : [1, 0.985, 1],
        transition: { duration: m === 'sad' ? 3.6 : 2.6, repeat: Infinity, ease: 'easeInOut' },
      });
      void shadow.start({ scale: 1, opacity: 1, transition: { duration: 0.3 } });
      void antenna.start({
        rotate: m === 'sad' ? [28, 32, 28] : [-6, 7, -6],
        transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
      });
      if (m === 'wave') {
        // A proper wave: lift, then swing from the shoulder.
        void armL.start({ rotate: [110, 150, 100, 150, 110], transition: { duration: 1.3, repeat: Infinity, ease: 'easeInOut' } });
        void armR.start({ rotate: [0, -6, 0], transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } });
      } else if (m === 'cheer') {
        void armL.start({ rotate: [105, 125, 105], transition: { duration: 0.6, repeat: Infinity, ease: 'easeInOut' } });
        void armR.start({ rotate: [-105, -125, -105], transition: { duration: 0.6, repeat: Infinity, ease: 'easeInOut', delay: 0.3 } });
        void root.start({ y: [0, -7, 0], transition: { duration: 0.6, repeat: Infinity, ease: 'easeOut' } });
      } else if (m === 'think') {
        // One hand up to the chin.
        void armL.start({ rotate: [6, 2, 6], transition: { duration: 2.6, repeat: Infinity } });
        void armR.start({ rotate: -128, transition: { type: 'spring', stiffness: 120, damping: 12 } });
      } else if (m === 'sad') {
        void armL.start({ rotate: -14, transition: { type: 'spring', stiffness: 90, damping: 10 } });
        void armR.start({ rotate: 14, transition: { type: 'spring', stiffness: 90, damping: 10 } });
      } else {
        void armL.start({ rotate: [0, 6, 0], transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } });
        void armR.start({ rotate: [0, -6, 0], transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } });
      }
    },
    [reduce, root, squash, shadow, antenna, armL, armR],
  );

  /** One jump: anticipation crouch, stretch up, optional backflip, squash on landing. */
  const hop = useCallback(
    async (height: number, flip = false) => {
      // Anticipation: crouch, antenna pushed down by the motion.
      await Promise.all([
        squash.start({ scaleY: 0.84, scaleX: 1.12, transition: { duration: 0.13, ease: 'easeOut' } }),
        root.start({ y: 3, transition: { duration: 0.13 } }),
        antenna.start({ rotate: 16, transition: { duration: 0.13 } }),
        armL.start({ rotate: 30, transition: { duration: 0.13 } }),
        armR.start({ rotate: -30, transition: { duration: 0.13 } }),
      ]);
      // Launch: stretch tall, arms fly up, antenna whips back.
      void squash.start({ scaleY: [1.14, 1], scaleX: [0.9, 1], transition: { duration: 0.3, ease: 'easeOut' } });
      void antenna.start({ rotate: -20, transition: { duration: 0.18 } });
      void armL.start({ rotate: 115, transition: { duration: 0.2 } });
      void armR.start({ rotate: -115, transition: { duration: 0.2 } });
      void shadow.start({ scale: 0.5, opacity: 0.45, transition: { duration: 0.3, ease: 'easeOut' } });
      await root.start({
        y: -height,
        rotate: flip ? -360 : 0,
        transition: { duration: flip ? 0.42 : 0.3, ease: [0.18, 0.75, 0.35, 1] },
      });
      // Fall.
      void shadow.start({ scale: 1.1, opacity: 1, transition: { duration: 0.22, ease: 'easeIn' } });
      await root.start({ y: 0, transition: { duration: 0.22, ease: [0.55, 0, 0.9, 0.45] } });
      if (flip) root.set({ rotate: 0 });
      // Landing: squash, recover with overshoot, antenna wobbles out the energy.
      void antenna.start({ rotate: [18, -12, 7, -3, 0], transition: { duration: 0.65, ease: 'easeOut' } });
      void armL.start({ rotate: [20, 0], transition: { duration: 0.35 } });
      void armR.start({ rotate: [-20, 0], transition: { duration: 0.35 } });
      void shadow.start({ scale: 1, transition: { duration: 0.25 } });
      await squash.start({
        scaleY: [0.8, 1.08, 0.97, 1],
        scaleX: [1.16, 0.95, 1.01, 1],
        transition: { duration: 0.42, ease: 'easeOut' },
      });
    },
    [squash, root, antenna, armL, armR, shadow],
  );

  // ------------------------------------------------------------------
  // Mood performances
  // ------------------------------------------------------------------

  useEffect(() => {
    setFace(FACE[mood]);
    if (reduce) return;
    let cancelled = false;
    busy.current = true;
    void (async () => {
      if (mood === 'happy') {
        setSparkles((n) => n + 1);
        await hop(18);
      } else if (mood === 'cheer') {
        setSparkles((n) => n + 1);
        await hop(22);
        if (cancelled) return;
        await sleep(60);
        setSparkles((n) => n + 1);
        await hop(36, true); // the backflip
      } else if (mood === 'sad') {
        // Slump: sink, tilt, shoulders drop, antenna wilts.
        await Promise.all([
          root.start({ y: 5, rotate: -6, transition: { type: 'spring', stiffness: 90, damping: 9 } }),
          squash.start({ scaleY: 0.93, scaleX: 1.05, transition: { duration: 0.4 } }),
          antenna.start({ rotate: 32, transition: { type: 'spring', stiffness: 60, damping: 6 } }),
        ]);
      } else if (mood === 'think') {
        await root.start({ rotate: [0, 7, 5], transition: { duration: 0.6, ease: 'easeOut' } });
      } else if (mood === 'wave') {
        await squash.start({ scaleY: [1, 1.08, 1], transition: { duration: 0.35 } });
      }
      if (cancelled) return;
      busy.current = false;
      idleLoop(mood);
    })();
    return () => {
      cancelled = true;
    };
  }, [mood, reduce, hop, idleLoop, root, squash, antenna]);

  // ------------------------------------------------------------------
  // Blinking: irregular, sometimes a double blink.
  // ------------------------------------------------------------------

  useEffect(() => {
    if (reduce) return;
    let t: number;
    const once = () => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 110);
    };
    const loop = () => {
      t = window.setTimeout(() => {
        once();
        if (Math.random() < 0.25) window.setTimeout(once, 260);
        loop();
      }, 1800 + Math.random() * 3200);
    };
    loop();
    return () => window.clearTimeout(t);
  }, [reduce]);

  // ------------------------------------------------------------------
  // Looking around: follow the pointer, otherwise glance about.
  // ------------------------------------------------------------------

  useEffect(() => {
    if (reduce) return;
    let lastPointer = 0;
    const lookAt = (clientX: number, clientY: number) => {
      const el = svgRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = clientX - (r.left + r.width / 2);
      const dy = clientY - (r.top + r.height * 0.45);
      const d = Math.hypot(dx, dy) || 1;
      // Ease toward the edge of the screen glass, never past it.
      const reach = Math.min(1, d / 220);
      lookX.set((dx / d) * 5 * reach);
      lookY.set((dy / d) * 3.5 * reach);
      lastPointer = Date.now();
    };
    const onPointer = (e: PointerEvent) => lookAt(e.clientX, e.clientY);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });

    const glance = window.setInterval(() => {
      if (Date.now() - lastPointer < 2500) return;
      // Bored: look somewhere at random, or back to centre.
      const centre = Math.random() < 0.4;
      lookX.set(centre ? 0 : (Math.random() - 0.5) * 9);
      lookY.set(centre ? 0 : (Math.random() - 0.5) * 5);
    }, 2200);

    return () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.clearInterval(glance);
    };
  }, [reduce, lookX, lookY]);

  // Thinking looks up and to the side, whatever the pointer is doing.
  useEffect(() => {
    if (mood === 'think') {
      lookX.set(4);
      lookY.set(-3);
    } else if (mood === 'sad') {
      lookY.set(3);
    }
  }, [mood, lookX, lookY]);

  // ------------------------------------------------------------------
  // Tap to boing.
  // ------------------------------------------------------------------

  const onTap = useCallback(() => {
    if (!interactive) return;
    sfx.boing();
    haptic.tap();
    if (reduce || busy.current) return;
    busy.current = true;
    setFace('surprised');
    void (async () => {
      await Promise.all([
        squash.start({ scaleY: [0.78, 1.18, 0.94, 1.03, 1], scaleX: [1.2, 0.88, 1.04, 0.99, 1], transition: { duration: 0.55 } }),
        antenna.start({ rotate: [-22, 20, -12, 6, 0], transition: { duration: 0.7 } }),
      ]);
      setFace(FACE[mood]);
      setSparkles((n) => n + 1);
      busy.current = false;
      idleLoop(mood);
    })();
  }, [interactive, reduce, squash, antenna, mood, idleLoop]);

  // ------------------------------------------------------------------
  // Drawing
  // ------------------------------------------------------------------

  const fbox = { transformBox: 'fill-box' as const };

  return (
    <svg
      ref={svgRef}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      onPointerDown={interactive ? onTap : undefined}
      style={{ overflow: 'visible', display: 'block', cursor: interactive ? 'pointer' : undefined, pointerEvents: interactive ? 'auto' : 'none', touchAction: 'manipulation' }}
      aria-hidden
    >
      <defs>
        <linearGradient id={`shell-${uid}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={SHELL_LIGHT} />
          <stop offset="0.55" stopColor={SHELL} />
          <stop offset="1" stopColor="#6644f0" />
        </linearGradient>
        <radialGradient id={`screen-${uid}`} cx="0.5" cy="0.4" r="0.75">
          <stop offset="0" stopColor="#221a55" />
          <stop offset="1" stopColor={SCREEN} />
        </radialGradient>
        <filter id={`glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id={`clip-${uid}`}>
          <rect x="31" y="33" width="58" height="44" rx="13" />
        </clipPath>
      </defs>

      {/* Shadow on the ground, reacting to height. */}
      <motion.ellipse cx="60" cy="113" rx="30" ry="5" fill="rgba(36, 22, 110, 0.18)" animate={shadow} style={{ ...fbox, originX: 0.5, originY: 0.5 }} />

      <motion.g animate={root} style={{ ...fbox, originX: 0.5, originY: 0.55 }}>
        {/* Feet stay outside the squash so Bit stays planted. */}
        <rect x="38" y="98" width="17" height="13" rx="6.5" fill={SHELL_DARK} />
        <rect x="65" y="98" width="17" height="13" rx="6.5" fill={SHELL_DARK} />

        <motion.g animate={squash} style={{ ...fbox, originX: 0.5, originY: 1 }}>
          {/* Antenna */}
          <motion.g animate={antenna} style={{ ...fbox, originX: 0.5, originY: 1 }}>
            <path d="M60 23 C60 16 62 12 64 8" stroke={SHELL_DARK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <motion.circle
              cx="64.5" cy="7" r="5.2"
              fill={mood === 'sad' ? '#8f8ab3' : face === 'happy' ? GLOW : '#ffbe2e'}
              filter={mood === 'sad' ? undefined : `url(#glow-${uid})`}
              animate={reduce || face !== 'happy' ? { scale: 1 } : { scale: [1, 1.45, 1] }}
              transition={{ duration: 0.5, repeat: face === 'happy' ? 3 : 0 }}
              style={{ ...fbox, originX: 0.5, originY: 0.5 }}
            />
          </motion.g>

          {/* Arms rotate from the shoulder (the end of the stroke nearest the body). */}
          <motion.g animate={armL} style={{ ...fbox, originX: 1, originY: 0 }}>
            <path d="M25 66 L15 80" stroke={SHELL_DARK} strokeWidth="10" strokeLinecap="round" />
          </motion.g>
          <motion.g animate={armR} style={{ ...fbox, originX: 0, originY: 0 }}>
            <path d="M95 66 L105 80" stroke={SHELL_DARK} strokeWidth="10" strokeLinecap="round" />
          </motion.g>

          {/* Shell: a 3D rounded monitor, dark underside first. */}
          <rect x="19" y="25" width="82" height="78" rx="25" fill={SHELL_DARK} />
          <rect x="19" y="21" width="82" height="78" rx="25" fill={`url(#shell-${uid})`} />
          <path d="M31 29 Q40 24 54 24" stroke="rgba(255,255,255,0.55)" strokeWidth="4" strokeLinecap="round" fill="none" />

          {/* Screen */}
          <rect x="29" y="31" width="62" height="48" rx="15" fill={SHELL_DARK} opacity="0.5" />
          <rect x="31" y="33" width="58" height="44" rx="13" fill={`url(#screen-${uid})`} />
          <g clipPath={`url(#clip-${uid})`}>
            {/* CRT scanlines */}
            {Array.from({ length: 11 }, (_, i) => (
              <rect key={i} x="31" y={35 + i * 4} width="58" height="1.2" fill="#ffffff" opacity="0.045" />
            ))}
            {/* Glass glare */}
            <path d="M36 36 L52 36 L40 56 L34 56 Z" fill="#ffffff" opacity="0.06" />

            {/* The face, which looks around as one unit. */}
            <motion.g style={{ x: lookX, y: lookY }} filter={`url(#glow-${uid})`}>
              <Eyes face={face} blink={blink} />
              <Mouth face={face} />
              {/* Blush */}
              <rect x="38" y="61" width="7" height="3.5" rx="1.75" fill={BLUSH} opacity={face === 'happy' ? 0.75 : 0.35} />
              <rect x="75" y="61" width="7" height="3.5" rx="1.75" fill={BLUSH} opacity={face === 'happy' ? 0.75 : 0.35} />
            </motion.g>

            {/* Sad: a tear rolls down the glass. */}
            {face === 'sad' && !reduce && (
              <motion.path
                d="M46 58 q-2.4 3.6 0 5.6 q2.4 -2 0 -5.6 z"
                fill="#7fd4ff"
                initial={{ y: 0, opacity: 0 }}
                animate={{ y: [0, 0, 14], opacity: [0, 1, 0] }}
                transition={{ duration: 1.8, times: [0, 0.25, 1], repeat: Infinity, repeatDelay: 0.8 }}
              />
            )}
          </g>

          {/* Power LED */}
          <motion.circle
            cx="60" cy="89" r="2.3"
            fill={mood === 'sad' ? '#ff4d6a' : GLOW}
            animate={reduce ? {} : { opacity: [1, 0.35, 1] }}
            transition={{ duration: mood === 'sad' ? 0.9 : 2.4, repeat: Infinity }}
          />
        </motion.g>
      </motion.g>

      {/* Thought bubble */}
      <AnimatePresence>
        {mood === 'think' && (
          <motion.g initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} style={{ ...fbox, originX: 0, originY: 1 }}>
            <circle cx="96" cy="20" r="3" fill="#ffffff" opacity="0.9" />
            <circle cx="103" cy="12" r="4.5" fill="#ffffff" opacity="0.9" />
            <rect x="98" y="-12" width="34" height="18" rx="9" fill="#ffffff" />
            {[106, 115, 124].map((cx, i) => (
              <motion.circle
                key={cx} cx={cx} cy="-3" r="2.6" fill={SHELL}
                animate={reduce ? {} : { opacity: [0.2, 1, 0.2], y: [0, -2, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
              />
            ))}
          </motion.g>
        )}
      </AnimatePresence>

      {/* Sparkles: a little burst each time Bit is pleased. */}
      {!reduce && sparkles > 0 && <Sparkles key={sparkles} />}
    </svg>
  );
}

function Eyes({ face, blink }: { face: Expression; blink: boolean }) {
  const eye = (cx: number, side: -1 | 1) => {
    if (face === 'happy') {
      // ^ ^
      return <path d={`M${cx - 6} 55 Q${cx} 45 ${cx + 6} 55`} stroke={GLOW} strokeWidth="3.6" fill="none" strokeLinecap="round" />;
    }
    if (face === 'surprised') {
      return <circle cx={cx} cy="51" r="5" stroke={GLOW} strokeWidth="3" fill="none" />;
    }
    const tall = face === 'sad' ? 9 : 14;
    const cy = face === 'sad' ? 54 : 51;
    return (
      <>
        <motion.rect
          x={cx - 4.2} y={cy - tall / 2} width="8.4" height={tall} rx="4.2" fill={GLOW}
          animate={{ scaleY: blink ? 0.12 : 1 }}
          transition={{ duration: 0.07 }}
          style={{ transformBox: 'fill-box', originX: 0.5, originY: 0.5 }}
        />
        {/* Sad brows: inner ends raised, outer ends low. (Inner ends low reads as angry.) */}
        {face === 'sad' && (
          <path d={`M${cx - 6} ${side === -1 ? 46 : 42.5} L${cx + 6} ${side === -1 ? 42.5 : 46}`} stroke={GLOW} strokeWidth="2.6" strokeLinecap="round" />
        )}
      </>
    );
  };
  return (
    <>
      {eye(47, -1)}
      {eye(73, 1)}
    </>
  );
}

function Mouth({ face }: { face: Expression }) {
  switch (face) {
    case 'happy':
      return <path d="M52 63 Q60 74 68 63 Z" fill={GLOW} />;
    case 'sad':
      return <path d="M53 69 Q60 63 67 69" stroke={GLOW} strokeWidth="3" fill="none" strokeLinecap="round" />;
    case 'surprised':
      return <ellipse cx="60" cy="66" rx="3.6" ry="4.4" fill={GLOW} />;
    case 'look':
      return <path d="M55 67 L66 65" stroke={GLOW} strokeWidth="3" strokeLinecap="round" />;
    default:
      return <path d="M53 64 Q60 70.5 67 64" stroke={GLOW} strokeWidth="3" fill="none" strokeLinecap="round" />;
  }
}

/** Four-point stars that pop around Bit's head. */
function Sparkles() {
  const spots = [
    { x: 12, y: 28, s: 1, d: 0.05 },
    { x: 106, y: 34, s: 0.8, d: 0.15 },
    { x: 20, y: 6, s: 0.6, d: 0.25 },
    { x: 98, y: 4, s: 0.9, d: 0.1 },
  ];
  return (
    <g>
      {spots.map((p, i) => (
        <motion.path
          key={i}
          d="M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z"
          fill={i % 2 ? '#ffbe2e' : GLOW}
          initial={{ x: p.x, y: p.y, scale: 0, rotate: 0, opacity: 1 }}
          animate={{ scale: [0, p.s * 1.3, 0], rotate: 90, opacity: [1, 1, 0] }}
          transition={{ duration: 0.8, delay: p.d, ease: 'easeOut' }}
          style={{ transformBox: 'fill-box', originX: 0.5, originY: 0.5 }}
        />
      ))}
    </g>
  );
}

