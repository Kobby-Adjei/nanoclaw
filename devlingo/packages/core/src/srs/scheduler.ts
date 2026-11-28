/**
 * Review queue construction.
 *
 * FSRS tells us *when* a concept is due. This module decides *what the learner
 * actually sees*: which concepts to surface, and which exercise to use for each.
 *
 * The indirection matters. A concept is not an exercise -- "list comprehension"
 * might be trained by a choice question, an assemble question or a code-write
 * question. Reviewing a concept with a different exercise each time tests the
 * concept rather than the memorised look of one card, which is the single
 * biggest weakness of naive flashcard systems applied to programming.
 */

import type { ConceptId, Exercise } from '../types/exercise.js';
import type { CardState, UserState } from '../types/user.js';
import type { ContentIndex, Track } from '../types/content.js';
import { cardStrength, createCard } from './fsrs.js';
import type { Rng } from '../util/random.js';

export interface DueConcept {
  conceptId: ConceptId;
  card: CardState;
  /** Recall probability right now. Lower means more urgent. */
  strength: number;
  /** Days overdue. Negative means not yet due. */
  overdueDays: number;
}

const MS_PER_DAY = 86_400_000;

/** Every card that is due at or before `now`, most overdue first. */
export function dueConcepts(user: UserState, now: Date): DueConcept[] {
  const out: DueConcept[] = [];
  for (const card of Object.values(user.cards)) {
    const dueAt = new Date(card.due).getTime();
    const overdueDays = (now.getTime() - dueAt) / MS_PER_DAY;
    if (overdueDays < 0) continue;
    out.push({
      conceptId: card.conceptId,
      card,
      strength: cardStrength(card, now),
      overdueDays,
    });
  }
  // Weakest first: the card closest to being forgotten is the one worth saving.
  out.sort((a, b) => a.strength - b.strength || b.overdueDays - a.overdueDays);
  return out;
}

/** Count of due cards, for the badge on the practice button. */
export function dueCount(user: UserState, now: Date): number {
  let count = 0;
  for (const card of Object.values(user.cards)) {
    if (new Date(card.due).getTime() <= now.getTime()) count += 1;
  }
  return count;
}

/**
 * Concepts the learner has met, grouped by how well they are holding, for the
 * strength view. Thresholds are deliberately coarse -- the learner needs "this
 * is slipping", not a probability.
 */
export function strengthBuckets(
  user: UserState,
  now: Date,
): { solid: ConceptId[]; fading: ConceptId[]; weak: ConceptId[] } {
  const solid: ConceptId[] = [];
  const fading: ConceptId[] = [];
  const weak: ConceptId[] = [];
  for (const card of Object.values(user.cards)) {
    if (card.phase === 'new') continue;
    const s = cardStrength(card, now);
    if (s >= 0.9) solid.push(card.conceptId);
    else if (s >= 0.7) fading.push(card.conceptId);
    else weak.push(card.conceptId);
  }
  return { solid, fading, weak };
}

/** All exercises in a track, indexed by the concepts they train. */
export function exercisesByConcept(track: Track): Map<ConceptId, Exercise[]> {
  const map = new Map<ConceptId, Exercise[]>();
  for (const unit of track.units) {
    for (const node of unit.nodes) {
      if (node.kind !== 'lesson') continue;
      for (const exercise of node.lesson.exercises) {
        for (const conceptId of exercise.conceptIds) {
          const list = map.get(conceptId);
          if (list) list.push(exercise);
          else map.set(conceptId, [exercise]);
        }
      }
    }
  }
  return map;
}

export interface PracticeSelection {
  exercises: Exercise[];
  /** Concepts this session is targeting, in queue order. */
  targetedConcepts: ConceptId[];
  /** True when there was nothing due and we fell back to weakest-known concepts. */
  isFallback: boolean;
}

/**
 * Build a practice session from the due queue.
 *
 * Only concepts the learner has actually unlocked are eligible -- practising
 * something you have not been taught is just a quiz.
 */
export function buildPracticeSession(
  index: ContentIndex,
  user: UserState,
  now: Date,
  rng: Rng,
  options: { length?: number; trackId?: string; unitId?: string } = {},
): PracticeSelection {
  const length = options.length ?? 12;
  const trackId = options.trackId ?? user.activeTrackId;
  const track = index.trackById.get(trackId);
  if (!track) return { exercises: [], targetedConcepts: [], isFallback: false };

  const pool = exercisesByConcept(track);

  // Restrict to a single unit when the practice node lives inside one.
  let allowedExerciseIds: Set<string> | null = null;
  if (options.unitId) {
    const unit = index.unitById.get(options.unitId);
    allowedExerciseIds = new Set();
    for (const node of unit?.nodes ?? []) {
      if (node.kind === 'lesson') {
        for (const ex of node.lesson.exercises) allowedExerciseIds.add(ex.id);
      }
    }
  }

  const eligible = (exercise: Exercise): boolean =>
    allowedExerciseIds === null || allowedExerciseIds.has(exercise.id);

  let queue = dueConcepts(user, now).filter((d) => pool.has(d.conceptId));
  let isFallback = false;

  if (queue.length === 0) {
    // Nothing due. Fall back to the weakest concepts the learner has seen, so
    // the practice button is never a dead end.
    isFallback = true;
    queue = Object.values(user.cards)
      .filter((card) => card.phase !== 'new' && pool.has(card.conceptId))
      .map((card) => ({
        conceptId: card.conceptId,
        card,
        strength: cardStrength(card, now),
        overdueDays: 0,
      }))
      .sort((a, b) => a.strength - b.strength);
  }

  const exercises: Exercise[] = [];
  const targetedConcepts: ConceptId[] = [];
  const usedExerciseIds = new Set<string>();

  for (const entry of queue) {
    if (exercises.length >= length) break;
    const candidates = (pool.get(entry.conceptId) ?? []).filter(
      (ex) => eligible(ex) && !usedExerciseIds.has(ex.id),
    );
    if (candidates.length === 0) continue;
    // Vary the exercise used for a concept between sessions.
    const picked = candidates[rng.int(0, candidates.length - 1)];
    if (!picked) continue;
    exercises.push(picked);
    usedExerciseIds.add(picked.id);
    targetedConcepts.push(entry.conceptId);
  }

  return { exercises, targetedConcepts, isFallback };
}

/**
 * Ensure a card exists for every concept an exercise touches, so a first
 * encounter inside a lesson starts tracking it.
 */
export function ensureCards(user: UserState, conceptIds: readonly ConceptId[], now: Date): void {
  for (const conceptId of conceptIds) {
    if (!user.cards[conceptId]) {
      user.cards[conceptId] = createCard(conceptId, now);
    }
  }
}

/**
 * Forecast of reviews per day for the next `days` days, for the stats chart.
 * Index 0 is today.
 */
export function reviewForecast(user: UserState, now: Date, days: number): number[] {
  const buckets = new Array<number>(days).fill(0);
  for (const card of Object.values(user.cards)) {
    if (card.phase === 'new') continue;
    const offset = Math.floor((new Date(card.due).getTime() - now.getTime()) / MS_PER_DAY);
    const slot = Math.max(0, offset);
    if (slot < days) {
      buckets[slot] = (buckets[slot] ?? 0) + 1;
    }
  }
  return buckets;
}
