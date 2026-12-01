/**
 * The Devlingo sound kit, synthesised live with the Web Audio API.
 *
 * No audio files, and nothing borrowed: every sound is built from a few
 * oscillators and noise. The palette is chosen to feel like *coding*:
 *
 *  - Taps are mechanical-keyboard clicks (filtered noise, pitch-jittered so a
 *    run of taps never sounds machine-gunned).
 *  - Success is a glassy FM bell in E major pentatonic. Consecutive correct
 *    answers climb the scale, so a streak audibly builds.
 *  - The signature motif -- E, B, G#, E (up an octave) -- closes every lesson.
 *  - A mistake is a soft, muted thud: it should register, never scold.
 *
 * Everything runs through a gentle compressor and a short echo, which is most
 * of the difference between "beep" and "produced".
 */

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let wet: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean): void {
  enabled = on;
}

function audio(): { ctx: AudioContext; out: GainNode; wet: GainNode } | null {
  if (!enabled || typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    // iPhones mute web audio when the ring switch is on silent, unless the
    // page says it is playing media. Byte's voice and the chimes are the
    // point of the app, so ask for playback like a music or video app.
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    ctx = new Ctor();
    // Master chain: everything -> compressor -> speakers.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    comp.attack.value = 0.003;
    comp.release.value = 0.15;
    comp.connect(ctx.destination);
    out = ctx.createGain();
    out.gain.value = 0.42;
    out.connect(comp);
    // A short feedback echo gives bells a sense of space.
    wet = ctx.createGain();
    wet.gain.value = 0.22;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.13;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 3800;
    wet.connect(delay).connect(tone).connect(fb).connect(delay);
    tone.connect(out);
    // One second of white noise, reused by clicks, whooshes and thuds.
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  // "interrupted" is Safari's state after a call or another app took the audio.
  if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') void ctx.resume();
  return out && wet ? { ctx, out, wet } : null;
}

/** Exponential envelope helper: fast attack, natural decay. */
function env(g: GainNode, t: number, peak: number, attack: number, decay: number): void {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

/**
 * FM bell: a sine carrier whose frequency is wobbled by a second sine. The
 * wobble depth decays faster than the tone, which is what makes a bell sound
 * bright on the strike and pure as it rings out.
 */
function bell(freq: number, at = 0, opts: { gain?: number; decay?: number; ratio?: number; echo?: boolean } = {}): void {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime + at;
  const decay = opts.decay ?? 0.55;
  const carrier = a.ctx.createOscillator();
  const mod = a.ctx.createOscillator();
  const modGain = a.ctx.createGain();
  const amp = a.ctx.createGain();
  carrier.frequency.value = freq;
  mod.frequency.value = freq * (opts.ratio ?? 3.5);
  modGain.gain.setValueAtTime(freq * 2.2, t);
  modGain.gain.exponentialRampToValueAtTime(freq * 0.05, t + decay * 0.6);
  mod.connect(modGain).connect(carrier.frequency);
  env(amp, t, opts.gain ?? 0.5, 0.004, decay);
  carrier.connect(amp).connect(a.out);
  if (opts.echo !== false) amp.connect(a.wet);
  carrier.start(t);
  mod.start(t);
  carrier.stop(t + decay + 0.05);
  mod.stop(t + decay + 0.05);
}

/** A plucked tone: triangle through a closing low-pass, like a soft marimba. */
function pluck(freq: number, at = 0, opts: { gain?: number; decay?: number; bend?: number } = {}): void {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime + at;
  const decay = opts.decay ?? 0.25;
  const osc = a.ctx.createOscillator();
  const lp = a.ctx.createBiquadFilter();
  const amp = a.ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, t);
  if (opts.bend) osc.frequency.exponentialRampToValueAtTime(freq * opts.bend, t + decay);
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(freq * 6, t);
  lp.frequency.exponentialRampToValueAtTime(freq * 1.2, t + decay);
  env(amp, t, opts.gain ?? 0.5, 0.005, decay);
  osc.connect(lp).connect(amp).connect(a.out);
  osc.start(t);
  osc.stop(t + decay + 0.05);
}

/** A burst of filtered noise: the body of clicks, thuds and whooshes. */
function noise(at: number, dur: number, filter: { type: BiquadFilterType; from: number; to?: number; q?: number }, gain: number): void {
  const a = audio();
  if (!a || !noiseBuf) return;
  const t = a.ctx.currentTime + at;
  const src = a.ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = a.ctx.createBiquadFilter();
  f.type = filter.type;
  f.Q.value = filter.q ?? 1;
  f.frequency.setValueAtTime(filter.from, t);
  if (filter.to) f.frequency.exponentialRampToValueAtTime(filter.to, t + dur);
  const amp = a.ctx.createGain();
  env(amp, t, gain, 0.002, dur);
  src.connect(f).connect(amp).connect(a.out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
}

// E major pentatonic, from E5 upward: the scale success climbs.
const LADDER = [659.25, 739.99, 830.61, 987.77, 1108.73, 1318.51, 1479.98, 1661.22, 1975.53];
const E5 = 659.25, GS5 = 830.61, B5 = 987.77, E6 = 1318.51, B6 = 1975.53;
const jitter = () => 0.94 + Math.random() * 0.12;

/** The synthesized kit: used directly for taps, and as the fallback for every recording. */
const synth = {
  /** Mechanical key click for taps and selections. */
  tap(): void {
    noise(0, 0.035, { type: 'bandpass', from: 3200 * jitter(), q: 2.5 }, 0.45);
    pluck(1900 * jitter(), 0, { gain: 0.07, decay: 0.04 });
  },
  /** A tile snapping into the answer: click plus a little "thock". */
  place(): void {
    noise(0, 0.04, { type: 'bandpass', from: 2600 * jitter(), q: 2 }, 0.45);
    pluck(520 * jitter(), 0, { gain: 0.22, decay: 0.08 });
  },
  /** Tile lifted back out: the same, lower and softer. */
  remove(): void {
    noise(0, 0.03, { type: 'bandpass', from: 1700 * jitter(), q: 2 }, 0.3);
    pluck(390 * jitter(), 0, { gain: 0.16, decay: 0.07 });
  },
  /** Correct: a rising bell pair that climbs with the current run. */
  correct(combo = 1): void {
    const step = Math.min(Math.max(combo - 1, 0), LADDER.length - 2);
    bell(LADDER[step]!, 0, { gain: 0.42, decay: 0.35 });
    bell(LADDER[step + 1]! * 1.5, 0.075, { gain: 0.4, decay: 0.7 });
  },
  /** Wrong: a soft muted thud with a falling minor second. */
  wrong(): void {
    noise(0, 0.12, { type: 'lowpass', from: 600, to: 120 }, 0.5);
    pluck(233, 0, { gain: 0.45, decay: 0.22, bend: 0.82 });
    pluck(220, 0.09, { gain: 0.35, decay: 0.28, bend: 0.8 });
  },
  /** A heart breaking: a detuned bell that sags. */
  heartLost(): void {
    bell(880, 0, { gain: 0.22, decay: 0.3, ratio: 1.41, echo: false });
    pluck(660, 0.06, { gain: 0.25, decay: 0.3, bend: 0.7 });
  },
  /** "5 in a row": a quick pentatonic run topped with a sparkle. */
  combo(): void {
    [0, 2, 4, 6].forEach((i, n) => bell(LADDER[i]!, n * 0.055, { gain: 0.3, decay: 0.3 }));
    bell(B6 * 1.33, 0.24, { gain: 0.22, decay: 0.8 });
  },
  /** The Devlingo motif: E-B-G#-E, then a shimmering chord. */
  complete(): void {
    [E5, B5, GS5, E6].forEach((f, i) => bell(f, i * 0.13, { gain: 0.45, decay: i === 3 ? 1.1 : 0.4 }));
    [E6, GS5 * 2, B6].forEach((f) => bell(f, 0.56, { gain: 0.18, decay: 1.4, ratio: 2 }));
    noise(0.52, 0.6, { type: 'highpass', from: 6000, q: 0.7 }, 0.08);
  },
  /** Rewards: a fast cascade down the ladder, like coins. */
  reward(): void {
    [8, 6, 7, 5, 6, 4].forEach((i, n) => bell(LADDER[i]!, n * 0.045, { gain: 0.24, decay: 0.35 }));
  },
  /** Streak: a rising whoosh that ignites into the top of the motif. */
  streak(): void {
    noise(0, 0.42, { type: 'bandpass', from: 300, to: 4200, q: 1.6 }, 0.35);
    bell(B5, 0.34, { gain: 0.4, decay: 0.4 });
    bell(E6, 0.44, { gain: 0.45, decay: 1.0 });
  },
  /** A lesson becoming available. */
  unlock(): void {
    [0, 2, 4].forEach((i, n) => pluck(LADDER[i]! / 2, n * 0.05, { gain: 0.3, decay: 0.18 }));
    bell(E6, 0.16, { gain: 0.3, decay: 0.6 });
  },
  /** Tapping Byte: a springy boing with a tiny chirp on top (synth fallback). */
  boing(): void {
    pluck(196, 0, { gain: 0.45, decay: 0.3, bend: 2.4 });
    bell(1318.51 * jitter(), 0.12, { gain: 0.18, decay: 0.25, echo: false });
  },
  /** Session failed: the motif, falling and soft. */
  fail(): void {
    [E6, B5, GS5, E5].forEach((f, i) => pluck(f, i * 0.16, { gain: 0.3, decay: 0.4 }));
  },
};

// ---------------------------------------------------------------------------
// Recorded sounds (generated with ElevenLabs, see public/audio)
// ---------------------------------------------------------------------------

const RECORDINGS = [
  'correct', 'wrong', 'combo', 'heart-lost', 'chest', 'coins', 'raccoon',
  'lesson-complete', 'streak', 'unit-complete',
  'quest-done', 'chest-tap', 'chest-upgrade', 'chest-open', 'boost', 'bits',
] as const;
type Recording = (typeof RECORDINGS)[number];

const buffers = new Map<Recording, AudioBuffer>();
let preloading: Promise<void> | null = null;

/**
 * Fetch and decode every recording once. Decoding happens off the main thread,
 * and the service worker caches the files, so later sessions start instantly
 * and work offline. Safe to call repeatedly.
 */
export function preloadSounds(): Promise<void> {
  if (preloading) return preloading;
  const a = audio();
  if (!a) return Promise.resolve();
  preloading = Promise.all(
    RECORDINGS.map(async (name) => {
      try {
        const res = await fetch(new URL(`./audio/${name}.mp3`, document.baseURI));
        if (!res.ok) return;
        buffers.set(name, await a.ctx.decodeAudioData(await res.arrayBuffer()));
      } catch {
        // Missing or undecodable: that moment falls back to the synthesized sound.
      }
    }),
  ).then(() => undefined);
  return preloading;
}

/** Play a recording if it has loaded; return false so the caller can fall back. */
function play(name: Recording, opts: { rate?: number; gain?: number } = {}): boolean {
  const a = audio();
  const buffer = buffers.get(name);
  if (!a || !buffer) return false;
  const src = a.ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = opts.rate ?? 1;
  const g = a.ctx.createGain();
  g.gain.value = opts.gain ?? 1;
  src.connect(g).connect(a.out);
  src.start();
  return true;
}

// ---- Byte's voice: studio recordings, one at a time ----

const voiceBuffers = new Map<string, Promise<AudioBuffer | null>>();
let voiceNow: AudioBufferSourceNode | null = null;

function loadVoice(key: string): Promise<AudioBuffer | null> {
  let p = voiceBuffers.get(key);
  if (!p) {
    const a = audio();
    p = a
      ? fetch(new URL(`./voice/${key}.mp3`, document.baseURI))
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
          .then((b) => a.ctx.decodeAudioData(b))
          .catch(() => null)
      : Promise.resolve(null);
    voiceBuffers.set(key, p);
  }
  return p;
}

/** Fetch a lesson's recordings ahead, so Byte speaks the moment a line appears. */
export function prefetchVoice(keys: string[]): void {
  for (const k of keys) void loadVoice(k);
}

/** Stop whatever Byte is saying. */
export function stopVoice(): void {
  try { voiceNow?.stop(); } catch { /* already ended */ }
  voiceNow = null;
}

/**
 * Play one of Byte's recordings, cutting off any line still playing. Resolves
 * false when the recording can't be played, so the caller can fall back.
 */
export async function playVoice(key: string, isCurrent: () => boolean, onEnded?: () => void): Promise<boolean> {
  const buffer = await loadVoice(key);
  const a = audio();
  if (!buffer || !a) return false;
  if (!isCurrent()) return true; // A newer line took over while this one loaded.
  stopVoice();
  const src = a.ctx.createBufferSource();
  src.buffer = buffer;
  const g = a.ctx.createGain();
  g.gain.value = 1.6; // Speech sits under the master gain meant for chimes.
  // Straight to the compressor's input, skipping the echo meant for bells.
  src.connect(g).connect(a.out);
  src.onended = () => {
    if (voiceNow === src) voiceNow = null;
    onEnded?.();
  };
  src.start();
  voiceNow = src;
  return true;
}

/** Whether sound is on at all (the Sound effects setting). */
export function soundEnabled(): boolean {
  return enabled;
}

// Semitone steps of a major pentatonic scale: each answer in a run plays one step higher.
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16];

export const sfx = {
  tap: synth.tap,
  place: synth.place,
  remove: synth.remove,
  unlock: synth.unlock,
  fail: synth.fail,
  /** Correct: the recorded chime, pitched up the scale as a run grows. */
  correct(combo = 1): void {
    const step = PENTATONIC[Math.min(Math.max(combo - 1, 0), PENTATONIC.length - 1)]!;
    if (!play('correct', { rate: 2 ** (step / 12) })) synth.correct(combo);
  },
  wrong(): void {
    if (!play('wrong')) synth.wrong();
  },
  heartLost(): void {
    if (!play('heart-lost', { gain: 0.9 })) synth.heartLost();
  },
  combo(): void {
    if (!play('combo')) synth.combo();
  },
  /** Lesson complete: the Devlingo theme. */
  complete(): void {
    if (!play('lesson-complete')) synth.complete();
  },
  streak(): void {
    if (!play('streak')) synth.streak();
  },
  /** A whole unit (trophy) finished: the big celebration. */
  unitComplete(): void {
    if (!play('unit-complete')) synth.complete();
  },
  /** Quest claims, achievements: a shower of coins. */
  reward(): void {
    if (!play('coins', { gain: 0.9 })) synth.reward();
  },
  /** Opening a chest on the path. */
  chest(): void {
    if (!play('chest')) synth.reward();
  },
  /** Byte starts a new line: a soft, rounded pop, like a speech bubble opening. */
  bubble(): void {
    const a = audio();
    if (!a) return;
    const t = a.ctx.currentTime;
    const o = a.ctx.createOscillator();
    const g = a.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(880, t + 0.07);
    env(g, t, 0.22, 0.006, 0.11);
    o.connect(g).connect(a.out);
    o.start(t);
    o.stop(t + 0.14);
  },
  /** Tapping the mascot: a raccoon chitter. */
  boing(): void {
    if (!play('raccoon', { rate: 0.94 + Math.random() * 0.14 })) synth.boing();
  },

  // ---- The reward flow: quest bars, the chest game, the reveal ----
  /** A quest bar reaches its goal. */
  questDone(): void {
    if (!play('quest-done')) synth.unlock();
  },
  /** A quest bar filling: a soft rising tick, pitched by how full it is. */
  barTick(fraction: number): void {
    synth.correct(1 + Math.round(fraction * 6));
  },
  /** Tapping the chest for a chance to upgrade; each tap a touch different. */
  chestTap(): void {
    if (!play('chest-tap', { rate: 0.95 + Math.random() * 0.12 })) synth.place();
  },
  /** The chest upgraded a rarity. */
  chestUpgrade(): void {
    if (!play('chest-upgrade')) synth.combo();
  },
  /** The chest bursts open. */
  chestOpen(): void {
    if (!play('chest-open')) synth.reward();
  },
  /** An XP boost reward. */
  boost(): void {
    if (!play('boost')) synth.streak();
  },
  /** Bonus XP tumbling into a heap. */
  bits(): void {
    if (!play('bits')) synth.reward();
  },
};
