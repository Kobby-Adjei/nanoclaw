/**
 * Seeded pseudo-random number generation.
 *
 * Used for interval fuzzing, exercise shuffling and league cohort generation.
 * Seeding matters: a shuffled exercise bank must look random to the learner but
 * stay stable across a re-render, and fuzzed intervals must be reproducible in
 * tests.
 */

export interface Rng {
  /** Uniform in [0, 1). */
  next(): number;
  /** Uniform integer in [min, max], inclusive. */
  int(min: number, max: number): number;
  /** Fisher-Yates shuffle, returning a new array. */
  shuffle<T>(items: readonly T[]): T[];
  /** Pick `count` distinct items, or all of them if count exceeds the length. */
  sample<T>(items: readonly T[], count: number): T[];
}

/** mulberry32: small, fast, good enough statistical quality for shuffling. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (min: number, max: number): number =>
    min + Math.floor(next() * (max - min + 1));

  const shuffle = <T,>(items: readonly T[]): T[] => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(next() * (i + 1));
      const a = out[i] as T;
      const b = out[j] as T;
      out[i] = b;
      out[j] = a;
    }
    return out;
  };

  const sample = <T,>(items: readonly T[], count: number): T[] =>
    shuffle(items).slice(0, Math.min(count, items.length));

  return { next, int, shuffle, sample };
}

/** Derive a stable 32-bit seed from a string, so ids can seed shuffles. */
export function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
