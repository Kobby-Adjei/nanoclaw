/**
 * FSRS-5 (Free Spaced Repetition Scheduler, version 5).
 *
 * Why this and not SM-2: SM-2 tracks a single "ease factor" and multiplies
 * intervals by it, which conflates how hard an item is with how well you
 * currently remember it. FSRS separates those into two state variables --
 * difficulty (D, intrinsic, 1-10) and stability (S, in days, how long until
 * recall probability falls to 90%) -- and models forgetting as an explicit
 * power-law curve. That lets us schedule for a chosen retention target and show
 * the learner a real "memory strength" number.
 *
 * The maths, for reference:
 *
 *   Retrievability   R(t,S) = (1 + F * t/S) ^ D_EXP      F = 19/81, D_EXP = -0.5
 *   Interval         I(r,S) = (S/F) * (r ^ (1/D_EXP) - 1)
 *
 * At r = 0.9 the interval equals S exactly, which is what makes S interpretable.
 *
 * Weights w0..w18 are the published FSRS-5 defaults, fitted over a large corpus
 * of real review logs. They are intentionally not tuned per-learner here; doing
 * that properly needs a review history long enough to fit against, which a new
 * install does not have.
 */

import type { CardState } from '../types/user.js';
import type { ConceptId } from '../types/exercise.js';
import { elapsedDays, MS_PER_DAY } from '../util/time.js';
import type { Rng } from '../util/random.js';

/** Again = forgot, Hard = recalled with difficulty, Good = recalled, Easy = trivial. */
export const Rating = {
  Again: 1,
  Hard: 2,
  Good: 3,
  Easy: 4,
} as const;

export type Rating = (typeof Rating)[keyof typeof Rating];

/** Published FSRS-5 default weights. */
export const FSRS5_DEFAULT_WEIGHTS: readonly number[] = [
  0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575,
  0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655,
  0.6621,
];

const DECAY = -0.5;
/** F such that R(S, S) = 0.9 exactly. F = 0.9^(1/DECAY) - 1 = 19/81. */
const FACTOR = 19 / 81;

const MIN_DIFFICULTY = 1;
const MAX_DIFFICULTY = 10;
const MIN_STABILITY = 0.01;

export interface FsrsConfig {
  weights: readonly number[];
  /** Target recall probability when the card comes up. Duolingo-ish default. */
  desiredRetention: number;
  /** Cap on interval length in days, so nothing disappears for a decade. */
  maximumInterval: number;
  /** Spread due dates to avoid review pile-ups on one day. */
  enableFuzz: boolean;
}

export const DEFAULT_FSRS_CONFIG: FsrsConfig = {
  weights: FSRS5_DEFAULT_WEIGHTS,
  desiredRetention: 0.9,
  maximumInterval: 365 * 2,
  enableFuzz: true,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function weight(config: FsrsConfig, i: number): number {
  const value = config.weights[i];
  if (value === undefined) throw new Error(`FSRS weight w${i} is missing`);
  return value;
}

/**
 * Probability of recall after `days` since the last review, given stability.
 * This is the forgetting curve: 1.0 at t=0, 0.9 at t=S, decaying as a power law.
 */
export function retrievability(days: number, stability: number): number {
  if (stability <= 0) return 0;
  return Math.pow(1 + FACTOR * (days / stability), DECAY);
}

/** Days until retrievability falls to `retention`, given stability. */
export function intervalForRetention(stability: number, retention: number): number {
  return (stability / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1);
}

/** S_0(G): stability for a card's very first review. */
function initialStability(config: FsrsConfig, rating: Rating): number {
  return Math.max(weight(config, rating - 1), MIN_STABILITY);
}

/** D_0(G): difficulty for a card's very first review. */
function initialDifficulty(config: FsrsConfig, rating: Rating): number {
  const d = weight(config, 4) - Math.exp(weight(config, 5) * (rating - 1)) + 1;
  return clamp(d, MIN_DIFFICULTY, MAX_DIFFICULTY);
}

/**
 * D': difficulty after a review. Two steps -- a linearly damped nudge from the
 * rating, then mean reversion toward the difficulty an "Easy" first review would
 * have produced. The reversion stops difficulty from ratcheting to 10 and
 * sticking there after a bad run.
 */
function nextDifficulty(config: FsrsConfig, difficulty: number, rating: Rating): number {
  const delta = -weight(config, 6) * (rating - 3);
  // Damping: the same rating moves an already-hard card less than an easy one.
  const nudged = difficulty + delta * ((10 - difficulty) / 9);
  const reverted =
    weight(config, 7) * initialDifficulty(config, Rating.Easy) +
    (1 - weight(config, 7)) * nudged;
  return clamp(reverted, MIN_DIFFICULTY, MAX_DIFFICULTY);
}

/**
 * S' after a successful recall. Stability grows most when the card was hard,
 * already stable is low, and retrievability at review time was low -- i.e. you
 * get the biggest memory gain from only-just remembering something difficult.
 */
function nextRecallStability(
  config: FsrsConfig,
  difficulty: number,
  stability: number,
  r: number,
  rating: Rating,
): number {
  const hardPenalty = rating === Rating.Hard ? weight(config, 15) : 1;
  const easyBonus = rating === Rating.Easy ? weight(config, 16) : 1;
  const growth =
    1 +
    Math.exp(weight(config, 8)) *
      (11 - difficulty) *
      Math.pow(stability, -weight(config, 9)) *
      (Math.exp(weight(config, 10) * (1 - r)) - 1) *
      hardPenalty *
      easyBonus;
  return Math.max(stability * growth, MIN_STABILITY);
}

/** S' after a lapse. Much lower, and lower still for difficult cards. */
function nextForgetStability(
  config: FsrsConfig,
  difficulty: number,
  stability: number,
  r: number,
): number {
  return (
    weight(config, 11) *
    Math.pow(difficulty, -weight(config, 12)) *
    (Math.pow(stability + 1, weight(config, 13)) - 1) *
    Math.exp(weight(config, 14) * (1 - r))
  );
}

/**
 * S' for a same-day repeat. Long-term formulas assume a day or more has passed;
 * within a session we use this instead, which is why re-answering a card you
 * just missed does not hand you a large interval.
 */
function shortTermStability(config: FsrsConfig, stability: number, rating: Rating): number {
  return Math.max(
    stability * Math.exp(weight(config, 17) * (rating - 3 + weight(config, 18))),
    MIN_STABILITY,
  );
}

/**
 * FSRS interval fuzzing. Without it, a day of heavy study creates a matching
 * spike of reviews weeks later. The spread widens with interval length.
 */
const FUZZ_RANGES = [
  { start: 2.5, end: 7.0, factor: 0.15 },
  { start: 7.0, end: 20.0, factor: 0.1 },
  { start: 20.0, end: Number.POSITIVE_INFINITY, factor: 0.05 },
] as const;

export function fuzzInterval(interval: number, maximumInterval: number, rng: Rng): number {
  if (interval < 2.5) return interval;
  let delta = 1;
  for (const range of FUZZ_RANGES) {
    delta += range.factor * Math.max(Math.min(interval, range.end) - range.start, 0);
  }
  const min = Math.max(2, Math.round(interval - delta));
  const max = Math.min(Math.round(interval + delta), maximumInterval);
  if (max <= min) return min;
  return rng.int(min, max);
}

export interface ReviewOutcome {
  card: CardState;
  /** Scheduled interval in days (fractional for same-day learning steps). */
  intervalDays: number;
  /** Retrievability at the moment of review, for "you remembered that at 73%". */
  retrievabilityAtReview: number;
}

/** A card that has never been seen. Due immediately. */
export function createCard(conceptId: ConceptId, now: Date): CardState {
  return {
    conceptId,
    stability: 0,
    difficulty: 0,
    lastReview: null,
    due: now.toISOString(),
    phase: 'new',
    reps: 0,
    lapses: 0,
  };
}

/**
 * Apply a review to a card and return its new state.
 *
 * Pure: give it the same card, rating, clock and RNG and it returns the same
 * result, which is what makes the scheduler testable and replayable.
 */
export function reviewCard(
  card: CardState,
  rating: Rating,
  now: Date,
  rng: Rng,
  config: FsrsConfig = DEFAULT_FSRS_CONFIG,
): ReviewOutcome {
  let stability: number;
  let difficulty: number;
  let r = 1;

  if (card.phase === 'new' || card.lastReview === null) {
    stability = initialStability(config, rating);
    difficulty = initialDifficulty(config, rating);
  } else {
    const since = elapsedDays(new Date(card.lastReview), now);
    r = retrievability(since, card.stability);
    difficulty = nextDifficulty(config, card.difficulty, rating);

    if (since < 1) {
      // Same session. Short-term step, not a real interval.
      stability = shortTermStability(config, card.stability, rating);
    } else if (rating === Rating.Again) {
      const lapsed = nextForgetStability(config, difficulty, card.stability, r);
      // A lapse must never increase stability; the formula can exceed S when S
      // is very small, so clamp it.
      stability = Math.max(Math.min(lapsed, card.stability), MIN_STABILITY);
    } else {
      stability = nextRecallStability(config, difficulty, card.stability, r, rating);
    }
  }

  const wasReview = card.phase === 'review' || card.phase === 'relearning';
  const phase: CardState['phase'] =
    rating === Rating.Again ? (wasReview ? 'relearning' : 'learning') : 'review';

  // A lapse brings the card back within the session rather than tomorrow.
  let intervalDays: number;
  if (rating === Rating.Again) {
    intervalDays = 5 / (24 * 60); // five minutes
  } else if (phase === 'review') {
    const ideal = intervalForRetention(stability, config.desiredRetention);
    const bounded = clamp(Math.round(ideal), 1, config.maximumInterval);
    intervalDays = config.enableFuzz ? fuzzInterval(bounded, config.maximumInterval, rng) : bounded;
  } else {
    intervalDays = 10 / (24 * 60); // ten minutes
  }

  return {
    card: {
      conceptId: card.conceptId,
      stability,
      difficulty,
      lastReview: now.toISOString(),
      due: new Date(now.getTime() + intervalDays * MS_PER_DAY).toISOString(),
      phase,
      reps: card.reps + 1,
      lapses: card.lapses + (rating === Rating.Again && wasReview ? 1 : 0),
    },
    intervalDays,
    retrievabilityAtReview: r,
  };
}

/**
 * Current recall probability for a card, used for the strength meter.
 * New cards read as 0; a card reviewed moments ago reads as ~1.
 */
export function cardStrength(card: CardState, now: Date): number {
  if (card.phase === 'new' || card.lastReview === null) return 0;
  return retrievability(elapsedDays(new Date(card.lastReview), now), card.stability);
}

/**
 * Translate a graded answer into an FSRS rating.
 *
 * FSRS expects the four-button self-report from flashcard apps, which we do not
 * have -- the learner never says "that was hard". So we infer it from signals we
 * do have: correctness, whether a hint was taken, and how long they took. This
 * mapping is the one genuinely judgement-based part of the scheduler.
 */
export function ratingFromOutcome(input: {
  correct: boolean;
  /** Partial credit, 0-1. Below `hardCreditThreshold` a "correct" counts as Hard. */
  credit: number;
  usedHint: boolean;
  responseMs: number;
  /** Rough expected answer time for this exercise kind, in ms. */
  expectedMs: number;
}): Rating {
  if (!input.correct) return Rating.Again;
  if (input.usedHint || input.credit < 1) return Rating.Hard;
  // Fast and clean: they clearly knew it, so push the interval out further.
  if (input.responseMs < input.expectedMs * 0.5) return Rating.Easy;
  // Slow but right: real retrieval effort, which is a Good, not an Easy.
  if (input.responseMs > input.expectedMs * 2) return Rating.Hard;
  return Rating.Good;
}
