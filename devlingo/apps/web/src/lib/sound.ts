/**
 * Sound effects, synthesised with the Web Audio API.
 *
 * No audio files: every effect is a few oscillators through an envelope. That
 * keeps the bundle tiny, works offline, and makes the sounds easy to tune. The
 * shapes are chosen for feel -- bright and rising for success, low and short for
 * a miss (a miss should register, not scold).
 */

type Wave = OscillatorType;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean): void {
  enabled = on;
}

/** Browsers only allow audio after a user gesture, so create lazily. */
function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (!enabled || typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return master ? { ctx, out: master } : null;
}

/** One enveloped note. `at` is seconds from now. */
function note(freq: number, at: number, dur: number, opts: { wave?: Wave; gain?: number; glideTo?: number } = {}): void {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime + at;
  const osc = a.ctx.createOscillator();
  const g = a.ctx.createGain();
  osc.type = opts.wave ?? 'triangle';
  osc.frequency.setValueAtTime(freq, t);
  if (opts.glideTo) osc.frequency.exponentialRampToValueAtTime(opts.glideTo, t + dur);
  const peak = opts.gain ?? 0.6;
  // Fast attack, exponential decay: percussive, like a struck bell.
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Notes in Hz. */
const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, E6: 1318.5, G6: 1568, C7: 2093 };

export const sfx = {
  /** A light tick for selecting a tile. */
  tap(): void {
    note(720, 0, 0.05, { wave: 'sine', gain: 0.18 });
  },
  /** Bright two-note rise. */
  correct(): void {
    note(N.A5, 0, 0.14, { gain: 0.5 });
    note(N.E6, 0.085, 0.26, { gain: 0.55 });
    note(N.E6 * 2, 0.085, 0.18, { wave: 'sine', gain: 0.08 });
  },
  /** Short low thud with a downward bend. */
  wrong(): void {
    note(196, 0, 0.22, { wave: 'square', gain: 0.16, glideTo: 140 });
    note(147, 0.02, 0.26, { wave: 'triangle', gain: 0.4, glideTo: 110 });
  },
  /** A heart breaking: a quick descending pair. */
  heartLost(): void {
    note(N.E5, 0, 0.1, { wave: 'sine', gain: 0.3 });
    note(N.C5 * 0.75, 0.08, 0.22, { wave: 'sine', gain: 0.3 });
  },
  /** Rising run for "5 in a row". */
  combo(): void {
    [N.C6, N.E6, N.G6].forEach((f, i) => note(f, i * 0.06, 0.16, { gain: 0.35 }));
  },
  /** Lesson-complete fanfare: arpeggio, then a held chord. */
  complete(): void {
    [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => note(f, i * 0.09, 0.22, { gain: 0.45 }));
    [N.C6, N.E6, N.G6].forEach((f) => note(f, 0.4, 0.7, { gain: 0.28 }));
    note(N.C7, 0.4, 0.5, { wave: 'sine', gain: 0.06 });
  },
  /** Sparkle for rewards: chests, quests, achievements. */
  reward(): void {
    [N.G5, N.B5, N.D5 * 2, N.G6, N.B5 * 2].forEach((f, i) => note(f, i * 0.045, 0.2, { wave: 'sine', gain: 0.3 }));
  },
  /** Streak extended: a warm whoosh up into a ding. */
  streak(): void {
    note(220, 0, 0.35, { wave: 'sawtooth', gain: 0.05, glideTo: 880 });
    note(N.G5, 0.28, 0.2, { gain: 0.45 });
    note(N.C6 * 1.5, 0.38, 0.5, { gain: 0.4 });
  },
  /** Session failed: a soft descending sigh. */
  fail(): void {
    [N.G5, N.E5, N.C5].forEach((f, i) => note(f, i * 0.14, 0.3, { wave: 'sine', gain: 0.3 }));
  },
};
