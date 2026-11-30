/**
 * Lesson session state machine.
 *
 * This is the loop the learner actually spends their time inside, so the rules
 * are worth stating plainly:
 *
 *  - The progress bar measures *cleared* exercises, not attempted ones. Getting
 *    one wrong does not advance it.
 *  - A first miss is tried again on the spot, with a nudge. A second miss shows
 *    the answer and sends the exercise to the end of the queue: it must be
 *    answered correctly before the session ends. You cannot fail your way forward.
 *  - A wrong answer costs a heart. At zero hearts the session ends unfinished.
 *  - Nothing is written to the learner's profile until the session completes,
 *    which is what makes abandoning a lesson cost-free but pointless.
 *
 * The machine is a pure reducer: every transition takes the state plus an event
 * and returns new state. No timers, no storage, no randomness beyond the seeded
 * RNG passed in. That makes the whole session replayable from its event log,
 * which is how the tests drive full lessons end to end.
 */

import type { Exercise } from '../types/exercise.js';
import type { Answer, Grade } from '../types/answer.js';
import { gradeAnswer } from './grading.js';
import { Rating, ratingFromOutcome } from '../srs/fsrs.js';
import type { Rng } from '../util/random.js';

export type SessionKind = 'lesson' | 'practice';
export type SessionStatus = 'active' | 'complete' | 'failed' | 'abandoned';

export interface AnsweredRecord {
  exerciseId: string;
  conceptIds: string[];
  correct: boolean;
  credit: number;
  usedHint: boolean;
  responseMs: number;
  rating: Rating;
  /** True when this was the learner's first attempt at this exercise. */
  firstAttempt: boolean;
}

export interface SessionState {
  kind: SessionKind;
  /** Path node this session came from, or null for an ad-hoc review. */
  nodeId: string | null;
  trackId: string;
  /** Remaining exercises, front of the array is current. */
  queue: Exercise[];
  /** Unique exercises in this session, which is the progress-bar denominator. */
  totalUnique: number;
  /** Unique exercises answered correctly at least once. */
  cleared: number;
  /** Full answer log, including repeats. */
  answers: AnsweredRecord[];
  /** Exercise ids missed at least once, for the "review your mistakes" list. */
  mistakeIds: string[];
  /** Exercise ids already attempted, so repeats are not counted as first tries. */
  attemptedIds: string[];
  /** Current correct-answer run. */
  combo: number;
  maxCombo: number;
  hearts: number;
  heartsUnlimited: boolean;
  status: SessionStatus;
  startedAt: string;
  /** Set when a hint has been revealed for the current exercise. */
  hintUsed: boolean;
  /** The current exercise was just missed once and is being tried again on the spot. */
  retrying: boolean;
}

/**
 * Kinds where a second try on the spot teaches nothing: with two options it is
 * a coin already flipped, a pairs board is fixed as you go, and an interview
 * answer is scored by what it covered.
 */
const NO_RETRY: ReadonlySet<Exercise['kind']> = new Set(['true_false', 'match_pairs', 'explain']);

export function startSession(input: {
  kind: SessionKind;
  nodeId: string | null;
  trackId: string;
  exercises: Exercise[];
  hearts: number;
  heartsUnlimited: boolean;
  now: Date;
  rng: Rng;
  /** Serve the exercises in the given order (a lesson's first play teaches in sequence). */
  keepOrder?: boolean;
}): SessionState {
  // Replays shuffle, so a repeated lesson is not the same lesson in the same order.
  const queue = input.keepOrder ? [...input.exercises] : input.rng.shuffle(input.exercises);
  return {
    kind: input.kind,
    nodeId: input.nodeId,
    trackId: input.trackId,
    queue,
    totalUnique: queue.length,
    cleared: 0,
    answers: [],
    mistakeIds: [],
    attemptedIds: [],
    combo: 0,
    maxCombo: 0,
    hearts: input.hearts,
    heartsUnlimited: input.heartsUnlimited,
    status: queue.length === 0 ? 'complete' : 'active',
    startedAt: input.now.toISOString(),
    hintUsed: false,
    retrying: false,
  };
}

export function currentExercise(session: SessionState): Exercise | null {
  return session.queue[0] ?? null;
}

/** Progress-bar fill, 0-1. */
export function sessionProgress(session: SessionState): number {
  if (session.totalUnique === 0) return 1;
  return session.cleared / session.totalUnique;
}

/** Rough expected answer time per exercise kind, used to infer FSRS ratings. */
const EXPECTED_MS: Record<string, number> = {
  choice: 6000,
  multi_choice: 11000,
  assemble: 14000,
  fill_blank: 13000,
  match_pairs: 18000,
  order_lines: 16000,
  predict_output: 15000,
  code_write: 90000,
  numeric: 14000,
  design_build: 25000,
  rank: 16000,
  true_false: 5000,
  hotspot: 12000,
  explain: 75000,
};

export function expectedMsFor(exercise: Exercise): number {
  return EXPECTED_MS[exercise.kind] ?? 10000;
}

export interface SubmitResult {
  session: SessionState;
  grade: Grade;
  /** True when this answer cost a heart. */
  heartLost: boolean;
  /** FSRS rating derived from the answer, applied to every concept it trains. */
  rating: Rating;
  /** Set when the session ended on this answer. */
  ended: 'complete' | 'failed' | null;
  /** Combo milestone crossed, for the "5 in a row!" flourish. */
  comboMilestone: number | null;
  /**
   * Wrong, but the learner tries again right now: the exercise stays at the
   * front of the queue and the answer is not revealed yet.
   */
  retry: boolean;
}

const COMBO_MILESTONES = [5, 10, 15, 20, 30];

export function revealHint(session: SessionState): SessionState {
  return session.hintUsed ? session : { ...session, hintUsed: true };
}

/**
 * Submit an answer for the current exercise.
 *
 * Correct: the exercise leaves the queue and the bar advances.
 * Wrong: a heart is lost. The first miss is retried on the spot; the second
 * reveals the answer and requeues the exercise at the back.
 */
export function submitAnswer(
  session: SessionState,
  answer: Answer,
  responseMs: number,
): SubmitResult {
  if (session.status !== 'active') {
    throw new Error(`Cannot submit into a session with status "${session.status}"`);
  }
  const exercise = currentExercise(session);
  if (!exercise) throw new Error('Session queue is empty but status is active');

  const grade = gradeAnswer(exercise, answer);
  const firstAttempt = !session.attemptedIds.includes(exercise.id);
  const rating = ratingFromOutcome({
    correct: grade.correct,
    credit: grade.credit,
    usedHint: session.hintUsed,
    responseMs,
    expectedMs: expectedMsFor(exercise),
  });

  const record: AnsweredRecord = {
    exerciseId: exercise.id,
    conceptIds: exercise.conceptIds,
    correct: grade.correct,
    credit: grade.credit,
    usedHint: session.hintUsed,
    responseMs,
    rating,
    firstAttempt,
  };

  const attemptedIds = firstAttempt
    ? [...session.attemptedIds, exercise.id]
    : session.attemptedIds;

  if (grade.correct) {
    const queue = session.queue.slice(1);
    const combo = session.combo + 1;
    const maxCombo = Math.max(session.maxCombo, combo);
    const cleared = session.cleared + 1;
    const done = queue.length === 0;
    const milestone = COMBO_MILESTONES.includes(combo) ? combo : null;

    return {
      session: {
        ...session,
        queue,
        cleared,
        combo,
        maxCombo,
        answers: [...session.answers, record],
        attemptedIds,
        hintUsed: false,
        retrying: false,
        status: done ? 'complete' : 'active',
      },
      grade,
      heartLost: false,
      rating,
      ended: done ? 'complete' : null,
      comboMilestone: milestone,
      retry: false,
    };
  }

  // Wrong. Lose a heart and reset the combo. A first miss is tried again on the
  // spot, with a nudge; a second miss shows the answer and sends the exercise
  // to the back of the queue, so it still has to be answered before the end.
  const hearts = session.heartsUnlimited ? session.hearts : Math.max(0, session.hearts - 1);
  const outOfHearts = !session.heartsUnlimited && hearts === 0;
  const retry = !outOfHearts && !session.retrying && !NO_RETRY.has(exercise.kind);
  const queue = retry ? session.queue : [...session.queue.slice(1), exercise];

  return {
    session: {
      ...session,
      queue,
      hearts,
      combo: 0,
      answers: [...session.answers, record],
      attemptedIds,
      mistakeIds: session.mistakeIds.includes(exercise.id)
        ? session.mistakeIds
        : [...session.mistakeIds, exercise.id],
      // The nudge stays up while the learner tries again.
      hintUsed: retry ? session.hintUsed : false,
      retrying: retry,
      status: outOfHearts ? 'failed' : 'active',
    },
    grade,
    heartLost: !session.heartsUnlimited,
    rating,
    ended: outOfHearts ? 'failed' : null,
    comboMilestone: null,
    retry,
  };
}

/**
 * Drop the current exercise without grading it. This is an escape hatch for
 * exercises the host cannot run -- a code challenge when the Python runtime
 * failed to load offline -- so a session can never become unfinishable. It
 * shrinks the denominator rather than counting as cleared or missed.
 */
export function skipExercise(session: SessionState): SessionState {
  if (session.status !== 'active') return session;
  const queue = session.queue.slice(1);
  const totalUnique = Math.max(session.cleared, session.totalUnique - 1);
  return {
    ...session,
    queue,
    totalUnique,
    hintUsed: false,
    retrying: false,
    status: queue.length === 0 ? 'complete' : 'active',
  };
}

export function abandonSession(session: SessionState): SessionState {
  return session.status === 'active' ? { ...session, status: 'abandoned' } : session;
}

export interface SessionSummary {
  kind: SessionKind;
  /** Unique exercises in the session. */
  total: number;
  /** Unique exercises answered right on the first try. */
  firstTryCorrect: number;
  /** Unique exercises missed at least once. */
  mistakes: number;
  /** First-try accuracy, 0-1. This is the number shown as "Accuracy". */
  accuracy: number;
  maxCombo: number;
  /** Wall-clock duration in ms. */
  durationMs: number;
  /** Distinct concepts touched. */
  conceptsReviewed: string[];
  perfect: boolean;
}

export function summarize(session: SessionState, now: Date): SessionSummary {
  const firstAttempts = session.answers.filter((a) => a.firstAttempt);
  const firstTryCorrect = firstAttempts.filter((a) => a.correct).length;
  const concepts = new Set<string>();
  for (const answer of session.answers) {
    for (const id of answer.conceptIds) concepts.add(id);
  }
  return {
    kind: session.kind,
    total: session.totalUnique,
    firstTryCorrect,
    mistakes: session.mistakeIds.length,
    accuracy: session.totalUnique === 0 ? 1 : firstTryCorrect / session.totalUnique,
    maxCombo: session.maxCombo,
    durationMs: Math.max(0, now.getTime() - new Date(session.startedAt).getTime()),
    conceptsReviewed: [...concepts],
    perfect: session.mistakeIds.length === 0 && session.totalUnique > 0,
  };
}
