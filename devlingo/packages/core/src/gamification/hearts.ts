/**
 * Hearts.
 *
 * Hearts exist to make mistakes cost something, which is what stops a learner
 * tapping randomly until the right answer lights up. They regenerate on a timer
 * so a bad session is a pause, never a wall -- and practising weak material
 * refills one, so the escape hatch is the behaviour we want anyway.
 */

import type { HeartsState } from '../types/user.js';

export const MAX_HEARTS = 5;
/** One heart every four hours, so an empty bar refills overnight. */
export const HEART_REGEN_MS = 4 * 60 * 60 * 1000;

export function createHearts(): HeartsState {
  return { count: MAX_HEARTS, max: MAX_HEARTS, nextRegenAt: null, unlimited: false };
}

/**
 * Apply any hearts earned by the passage of time. Call this on load and before
 * any read of `count`; hearts regenerate while the app is closed.
 */
export function regenerateHearts(hearts: HeartsState, now: Date): HeartsState {
  if (hearts.unlimited || hearts.count >= hearts.max || hearts.nextRegenAt === null) {
    return hearts.nextRegenAt === null ? hearts : { ...hearts, nextRegenAt: null };
  }

  let count = hearts.count;
  let nextAt = new Date(hearts.nextRegenAt).getTime();

  while (count < hearts.max && now.getTime() >= nextAt) {
    count += 1;
    nextAt += HEART_REGEN_MS;
  }

  return {
    ...hearts,
    count,
    nextRegenAt: count >= hearts.max ? null : new Date(nextAt).toISOString(),
  };
}

export function loseHeart(hearts: HeartsState, now: Date): HeartsState {
  if (hearts.unlimited || hearts.count <= 0) return hearts;
  const count = hearts.count - 1;
  return {
    ...hearts,
    count,
    // Start the regeneration clock on the first heart lost from a full bar.
    nextRegenAt:
      hearts.nextRegenAt ?? new Date(now.getTime() + HEART_REGEN_MS).toISOString(),
  };
}

/** Refill one heart as a reward for clearing a practice session. */
export function earnHeart(hearts: HeartsState): HeartsState {
  if (hearts.count >= hearts.max) return hearts;
  const count = hearts.count + 1;
  return { ...hearts, count, nextRegenAt: count >= hearts.max ? null : hearts.nextRegenAt };
}

export function refillHearts(hearts: HeartsState): HeartsState {
  return { ...hearts, count: hearts.max, nextRegenAt: null };
}

/** Milliseconds until the next heart, or 0 when full or unlimited. */
export function msUntilNextHeart(hearts: HeartsState, now: Date): number {
  if (hearts.unlimited || hearts.count >= hearts.max || hearts.nextRegenAt === null) return 0;
  return Math.max(0, new Date(hearts.nextRegenAt).getTime() - now.getTime());
}

export function canStartLesson(hearts: HeartsState): boolean {
  return hearts.unlimited || hearts.count > 0;
}
