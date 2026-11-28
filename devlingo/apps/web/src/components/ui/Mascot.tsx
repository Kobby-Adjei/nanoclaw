/**
 * Byte -- the Devlingo mascot. An original character: a hacker raccoon in a
 * hoodie, headphones round the neck, a `</>` patch on the chest.
 *
 * The body is a real 3D render (Blender, Cycles, actual hair strands; see
 * scripts/render-raccoon.py), split into layers so it can be animated in 2D:
 *
 *   shadow                  shrinks and fades while Byte is airborne
 *   root (y, rotate)        jumps, flips, slumps
 *     squash (scale)        squash and stretch, anchored at the feet
 *       tail                wags from its base, lags behind the body
 *       body
 *       armL / armR         rotate from the shoulder
 *       head (rotate)       tilts from the neck
 *         eyes
 *         pupils (x, y)     follow the pointer, clipped to the eyeballs
 *         lids              live SVG: blinks, sleepy, happy squint, sad droop
 *         mouth             live SVG: smirk, grin, frown, gasp
 *
 * Each layer was rendered with every other part still in the scene, so the
 * contact shadows are real. Stacked back to front, the layers reproduce the
 * full render; mascot-layers.json says where each cropped image sits.
 *
 * Every mood is a short performance built on the classic principles --
 * anticipation before a jump, stretch on the way up, squash on landing,
 * follow-through in the tail -- and then settles into an idle loop.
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
import LAYERS from './mascot-layers.json';

export type Mood = 'idle' | 'happy' | 'cheer' | 'sad' | 'think' | 'wave';

type Expression = 'open' | 'happy' | 'sad' | 'look' | 'surprised';

type LayerName = keyof typeof LAYERS;

const MASK = '#24212a'; // the fur mask round the eyes, as lit in the render
const MASK_EDGE = '#3a3540';
const MOUTH = '#2a1f26';
const TONGUE = '#ff6f91';
const GLOW = '#4af2c8';

/** Eyeballs in rig units (the render's 120 x 120 square). */
const EYES = [
  { cx: 45.9, cy: 44.6, side: -1 as const },
  { cx: 74.1, cy: 44.6, side: 1 as const },
];
const EYE_RX = 7.4;
const EYE_RY = 7.9;

const NECK = { x: 60, y: 70 };
const TAIL_BASE = { x: 74, y: 100 };
const SHOULDER_L = { x: 44, y: 81 };
const SHOULDER_R = { x: 76, y: 81 };
const FEET_Y = 108;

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

function Layer({ name }: { name: LayerName }) {
  const l = LAYERS[name];
  return (
    <image
      href={`${import.meta.env.BASE_URL}${l.href}`}
      x={l.x}
      y={l.y}
      width={l.w}
      height={l.h}
      preserveAspectRatio="none"
    />
  );
}

/**
 * Rotate and scale a layer about a point in rig units. framer-motion owns
 * transform-origin (a plain transformOrigin style is overwritten), so the
 * point goes in as originX/Y fractions of the 120-unit view box.
 */
function pivot(p: { x: number; y: number }) {
  return { transformBox: 'view-box' as const, originX: p.x / 120, originY: p.y / 120 };
}

export function Mascot({
  mood = 'idle',
  size = 120,
  interactive = true,
}: {
  mood?: Mood;
  size?: number;
  /** Tap to boing. Off where Byte is purely decorative. */
  interactive?: boolean;
}): ReactElement {
  const reduce = useReducedMotion() ?? false;
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const svgRef = useRef<SVGSVGElement>(null);

  const root = useAnimationControls();
  const squash = useAnimationControls();
  const shadow = useAnimationControls();
  const tail = useAnimationControls();
  const head = useAnimationControls();
  const armL = useAnimationControls();
  const armR = useAnimationControls();

  // The pupils drift toward wherever the learner last pointed.
  const lookX = useSpring(0, { stiffness: 160, damping: 16 });
  const lookY = useSpring(0, { stiffness: 160, damping: 16 });

  const [face, setFace] = useState<Expression>(FACE[mood]);
  const [blink, setBlink] = useState(false);
  const [sparkles, setSparkles] = useState(0);
  const busy = useRef(false);

  // ------------------------------------------------------------------
  // Building blocks
  // ------------------------------------------------------------------

  /** Breathing, a lazy tail wag and swaying arms: life when nothing is happening. */
  const idleLoop = useCallback(
    (m: Mood) => {
      if (reduce) return;
      const sad = m === 'sad';
      void root.start({ y: 0, rotate: 0, transition: { type: 'spring', stiffness: 160, damping: 14 } });
      void squash.start({
        scaleY: sad ? [0.96, 0.975, 0.96] : [1, 1.025, 1],
        scaleX: sad ? [1.03, 1.02, 1.03] : [1, 0.99, 1],
        transition: { duration: sad ? 3.6 : 2.6, repeat: Infinity, ease: 'easeInOut' },
      });
      void shadow.start({ scale: 1, opacity: 1, transition: { duration: 0.3 } });
      void tail.start({
        rotate: sad ? [-4, -2, -4] : m === 'cheer' ? [-14, 12, -14] : [-6, 6, -6],
        transition: { duration: sad ? 3.4 : m === 'cheer' ? 0.6 : 2.4, repeat: Infinity, ease: 'easeInOut' },
      });
      void head.start({
        rotate: sad ? [-7, -6, -7] : m === 'think' ? [7, 9, 7] : [-2, 2, -2],
        y: sad ? 1.5 : 0,
        transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
      });
      if (m === 'wave') {
        // A proper wave: lift, then swing from the shoulder.
        void armL.start({ rotate: [95, 130, 85, 130, 95], transition: { duration: 1.3, repeat: Infinity, ease: 'easeInOut' } });
        void armR.start({ rotate: [0, -5, 0], transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } });
      } else if (m === 'cheer') {
        void armL.start({ rotate: [100, 120, 100], transition: { duration: 0.6, repeat: Infinity, ease: 'easeInOut' } });
        void armR.start({ rotate: [-100, -120, -100], transition: { duration: 0.6, repeat: Infinity, ease: 'easeInOut', delay: 0.3 } });
        void root.start({ y: [0, -6, 0], transition: { duration: 0.6, repeat: Infinity, ease: 'easeOut' } });
      } else if (m === 'think') {
        // One paw up toward the chin.
        void armL.start({ rotate: [4, 1, 4], transition: { duration: 2.6, repeat: Infinity } });
        void armR.start({ rotate: -70, transition: { type: 'spring', stiffness: 120, damping: 12 } });
      } else if (sad) {
        void armL.start({ rotate: -8, transition: { type: 'spring', stiffness: 90, damping: 10 } });
        void armR.start({ rotate: 8, transition: { type: 'spring', stiffness: 90, damping: 10 } });
      } else {
        void armL.start({ rotate: [0, 5, 0], transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } });
        void armR.start({ rotate: [0, -5, 0], transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } });
      }
    },
    [reduce, root, squash, shadow, tail, head, armL, armR],
  );

  /** One jump: anticipation crouch, stretch up, optional backflip, squash on landing. */
  const hop = useCallback(
    async (height: number, flip = false) => {
      // Anticipation: crouch, tail pushed down by the motion.
      await Promise.all([
        squash.start({ scaleY: 0.86, scaleX: 1.1, transition: { duration: 0.13, ease: 'easeOut' } }),
        root.start({ y: 3, transition: { duration: 0.13 } }),
        tail.start({ rotate: 14, transition: { duration: 0.13 } }),
        head.start({ rotate: 0, y: 1.5, transition: { duration: 0.13 } }),
        armL.start({ rotate: 25, transition: { duration: 0.13 } }),
        armR.start({ rotate: -25, transition: { duration: 0.13 } }),
      ]);
      // Launch: stretch tall, arms fly up, tail whips back.
      void squash.start({ scaleY: [1.12, 1], scaleX: [0.92, 1], transition: { duration: 0.3, ease: 'easeOut' } });
      void tail.start({ rotate: -18, transition: { duration: 0.18 } });
      void head.start({ y: -1.5, transition: { duration: 0.2 } });
      void armL.start({ rotate: 105, transition: { duration: 0.2 } });
      void armR.start({ rotate: -105, transition: { duration: 0.2 } });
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
      // Landing: squash, recover with overshoot, the tail wobbles out the energy.
      void tail.start({ rotate: [16, -10, 6, -2, 0], transition: { duration: 0.65, ease: 'easeOut' } });
      void head.start({ y: [2, -0.5, 0], transition: { duration: 0.4, ease: 'easeOut' } });
      void armL.start({ rotate: [18, 0], transition: { duration: 0.35 } });
      void armR.start({ rotate: [-18, 0], transition: { duration: 0.35 } });
      void shadow.start({ scale: 1, transition: { duration: 0.25 } });
      await squash.start({
        scaleY: [0.82, 1.07, 0.97, 1],
        scaleX: [1.14, 0.96, 1.01, 1],
        transition: { duration: 0.42, ease: 'easeOut' },
      });
    },
    [squash, root, tail, head, armL, armR, shadow],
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
        await hop(16);
      } else if (mood === 'cheer') {
        setSparkles((n) => n + 1);
        await hop(20);
        if (cancelled) return;
        await sleep(60);
        setSparkles((n) => n + 1);
        await hop(34, true); // the backflip
      } else if (mood === 'sad') {
        // Slump: sink, head droops, shoulders drop, tail goes limp.
        await Promise.all([
          root.start({ y: 3, transition: { type: 'spring', stiffness: 90, damping: 9 } }),
          head.start({ rotate: -8, y: 2, transition: { type: 'spring', stiffness: 80, damping: 8 } }),
          squash.start({ scaleY: 0.95, scaleX: 1.04, transition: { duration: 0.4 } }),
          tail.start({ rotate: -6, transition: { type: 'spring', stiffness: 60, damping: 6 } }),
        ]);
      } else if (mood === 'think') {
        await head.start({ rotate: [0, 10, 8], transition: { duration: 0.6, ease: 'easeOut' } });
      } else if (mood === 'wave') {
        await squash.start({ scaleY: [1, 1.06, 1], transition: { duration: 0.35 } });
      }
      if (cancelled) return;
      busy.current = false;
      idleLoop(mood);
    })();
    return () => {
      cancelled = true;
    };
  }, [mood, reduce, hop, idleLoop, root, squash, head, tail]);

  // ------------------------------------------------------------------
  // Blinking: irregular, sometimes a double blink.
  // ------------------------------------------------------------------

  useEffect(() => {
    if (reduce) return;
    let t: number;
    const once = () => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 120);
    };
    const loop = () => {
      t = window.setTimeout(() => {
        once();
        if (Math.random() < 0.25) window.setTimeout(once, 280);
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
      const dy = clientY - (r.top + r.height * 0.37);
      const d = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, d / 220);
      lookX.set((dx / d) * 2.2 * reach);
      lookY.set((dy / d) * 1.8 * reach);
      lastPointer = Date.now();
    };
    const onPointer = (e: PointerEvent) => lookAt(e.clientX, e.clientY);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });

    const glance = window.setInterval(() => {
      if (Date.now() - lastPointer < 2500) return;
      // Bored: look somewhere at random, or back to centre.
      const centre = Math.random() < 0.4;
      lookX.set(centre ? 0 : (Math.random() - 0.5) * 4);
      lookY.set(centre ? 0 : (Math.random() - 0.5) * 2.6);
    }, 2200);

    return () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.clearInterval(glance);
    };
  }, [reduce, lookX, lookY]);

  // Thinking looks up and to the side, sad looks down, whatever the pointer is doing.
  useEffect(() => {
    if (mood === 'think') {
      lookX.set(2);
      lookY.set(-1.8);
    } else if (mood === 'sad') {
      lookY.set(1.6);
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
        squash.start({ scaleY: [0.8, 1.15, 0.95, 1.03, 1], scaleX: [1.18, 0.9, 1.04, 0.99, 1], transition: { duration: 0.55 } }),
        tail.start({ rotate: [-20, 18, -10, 5, 0], transition: { duration: 0.7 } }),
        head.start({ rotate: [0, -6, 4, -1, 0], transition: { duration: 0.6 } }),
      ]);
      setFace(FACE[mood]);
      setSparkles((n) => n + 1);
      busy.current = false;
      idleLoop(mood);
    })();
  }, [interactive, reduce, squash, tail, head, mood, idleLoop]);

  // ------------------------------------------------------------------
  // Drawing
  // ------------------------------------------------------------------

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
        <clipPath id={`eyes-${uid}`}>
          {EYES.map((e) => (
            <ellipse key={e.cx} cx={e.cx} cy={e.cy} rx={EYE_RX} ry={EYE_RY} />
          ))}
        </clipPath>
        {/* Lids cover the white rim too, so they clip a touch wider. */}
        <clipPath id={`lids-${uid}`}>
          {EYES.map((e) => (
            <ellipse key={e.cx} cx={e.cx} cy={e.cy} rx={EYE_RX + 0.9} ry={EYE_RY + 0.9} />
          ))}
        </clipPath>
        <linearGradient id={`lid-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={MASK} />
          <stop offset="0.85" stopColor={MASK} />
          <stop offset="1" stopColor={MASK_EDGE} />
        </linearGradient>
        <linearGradient id={`lower-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={MASK_EDGE} />
          <stop offset="0.15" stopColor={MASK} />
        </linearGradient>
        <radialGradient id={`shadow-${uid}`}>
          <stop offset="0" stopColor="rgba(30, 18, 80, 0.32)" />
          <stop offset="1" stopColor="rgba(30, 18, 80, 0)" />
        </radialGradient>
      </defs>

      {/* Shadow on the ground, reacting to height. */}
      <motion.ellipse
        cx="60" cy={FEET_Y + 1} rx="34" ry="6"
        fill={`url(#shadow-${uid})`}
        animate={shadow}
        style={pivot({ x: 60, y: FEET_Y + 1 })}
      />

      <motion.g animate={root} style={pivot({ x: 60, y: 70 })}>
        <motion.g animate={squash} style={pivot({ x: 60, y: FEET_Y })}>
          <motion.g animate={tail} style={pivot(TAIL_BASE)}>
            <Layer name="tail" />
          </motion.g>
          <Layer name="body" />
          <motion.g animate={armL} style={pivot(SHOULDER_L)}>
            <Layer name="armL" />
          </motion.g>
          <motion.g animate={armR} style={pivot(SHOULDER_R)}>
            <Layer name="armR" />
          </motion.g>

          <motion.g animate={head} style={pivot(NECK)}>
            <Layer name="head" />
            <Layer name="eyes" />
            <g clipPath={`url(#eyes-${uid})`}>
              <motion.g style={{ x: lookX, y: lookY }}>
                <Layer name="pupils" />
              </motion.g>
            </g>
            <g clipPath={`url(#lids-${uid})`}>
              {EYES.map((e) => (
                <Lids key={e.cx} {...e} face={face} blink={blink} uid={uid} />
              ))}
            </g>
            <Mouth face={face} />

            {/* Sad: a tear wells up and rolls down the cheek fur. */}
            {face === 'sad' && !reduce && (
              <motion.path
                d="M41 52.5 q-1.9 2.9 0 4.5 q1.9 -1.6 0 -4.5 z"
                fill="#9fe0ff"
                stroke="rgba(255,255,255,0.8)"
                strokeWidth="0.4"
                initial={{ y: 0, opacity: 0 }}
                animate={{ y: [0, 0, 9], opacity: [0, 1, 0] }}
                transition={{ duration: 1.8, times: [0, 0.25, 1], repeat: Infinity, repeatDelay: 0.8 }}
              />
            )}
          </motion.g>
        </motion.g>
      </motion.g>

      {/* Thought bubble */}
      <AnimatePresence>
        {mood === 'think' && (
          <motion.g initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} style={pivot({ x: 96, y: 22 })}>
            <circle cx="96" cy="20" r="3" fill="#ffffff" opacity="0.9" />
            <circle cx="103" cy="12" r="4.5" fill="#ffffff" opacity="0.9" />
            <rect x="98" y="-12" width="34" height="18" rx="9" fill="#ffffff" />
            {[106, 115, 124].map((cx, i) => (
              <motion.circle
                key={cx} cx={cx} cy="-3" r="2.6" fill="#7b5cff"
                animate={reduce ? {} : { opacity: [0.2, 1, 0.2], y: [0, -2, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
              />
            ))}
          </motion.g>
        )}
      </AnimatePresence>

      {/* Sparkles: a little burst each time Byte is pleased. */}
      {!reduce && sparkles > 0 && <Sparkles key={sparkles} />}
    </svg>
  );
}

/**
 * Eyelids in the colour of the fur mask. The upper lid is the bottom edge of a
 * big ellipse lowered over the eye, so it is naturally curved; the lower lid
 * is the top edge of one raised from below, which gives the smiling squint.
 */
function Lids({
  cx,
  cy,
  side,
  face,
  blink,
  uid,
}: {
  cx: number;
  cy: number;
  side: -1 | 1;
  face: Expression;
  blink: boolean;
  uid: string;
}) {
  const top = cy - EYE_RY - 1;
  // How far the upper lid comes down, as a fraction of the eye's height.
  const upper = blink ? 1.05 : face === 'happy' ? 0.04 : face === 'sad' ? 0.3 : face === 'look' ? 0.22 : face === 'surprised' ? 0 : 0.12;
  // How far the lower lid comes up.
  const lower = blink ? 0 : face === 'happy' ? 0.36 : face === 'sad' ? 0.06 : 0;
  // Sad lids droop at the outer corners (clockwise is positive in SVG).
  const tilt = face === 'sad' ? side * 12 : 0;
  const h = (EYE_RY + 1) * 2;
  const spring = { type: 'spring' as const, stiffness: blink ? 900 : 300, damping: blink ? 45 : 24 };
  return (
    <>
      <motion.ellipse
        cx={cx} cy={top - 11} rx={EYE_RX + 6} ry={12}
        fill={`url(#lid-${uid})`}
        initial={false}
        animate={{ y: upper * h, rotate: tilt }}
        transition={spring}
        style={pivot({ x: cx, y: top })}
      />
      <motion.ellipse
        cx={cx} cy={cy + EYE_RY + 1 + 10.5} rx={EYE_RX + 5} ry={11}
        fill={`url(#lower-${uid})`}
        initial={false}
        animate={{ y: -lower * h }}
        transition={spring}
      />
    </>
  );
}

function Mouth({ face }: { face: Expression }) {
  // Hangs from the bottom of the nose (60, 54.3) on the white muzzle.
  const line = { stroke: MOUTH, strokeWidth: 1.15, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (face) {
    case 'happy':
      return (
        <g>
          <path d="M60 54.4 L60 56" {...line} />
          <path d="M54.6 56.2 Q60 57.6 65.4 56.2 Q64.2 63.2 60 63.4 Q55.8 63.2 54.6 56.2 Z" fill={MOUTH} />
          <path d="M56.8 60.9 Q60 58.9 63.2 60.9 Q62 63.1 60 63.2 Q58 63.1 56.8 60.9 Z" fill={TONGUE} />
        </g>
      );
    case 'sad':
      return (
        <g>
          <path d="M60 54.4 L60 57" {...line} />
          <path d="M55.5 60.2 Q60 56.6 64.5 60.2" {...line} />
        </g>
      );
    case 'surprised':
      return (
        <g>
          <path d="M60 54.4 L60 56" {...line} />
          <ellipse cx="60" cy="59.2" rx="2.4" ry="3" fill={MOUTH} />
        </g>
      );
    case 'look':
      return (
        <g>
          <path d="M60 54.4 L60 56.6" {...line} />
          <path d="M56.5 57.8 Q59 57.4 63.5 56.4" {...line} />
        </g>
      );
    default:
      // A sly hacker smirk, one corner up.
      return (
        <g>
          <path d="M60 54.4 L60 56.4" {...line} />
          <path d="M55.6 56.4 Q57.8 58.6 60 56.4 Q62.6 58.8 65 55.2" {...line} />
        </g>
      );
  }
}

/** Four-point stars that pop around Byte's head. */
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
