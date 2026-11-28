/**
 * Streaks.
 *
 * A streak is the single most effective retention mechanic Duolingo has, and it
 * works because of one rule: it is reckoned in *local calendar days*, so the
 * learner's intuition about "today" and the app's agree. Everything here takes
 * an explicit date key so there is no hidden clock.
 *
 * Freezes let one missed day pass without breaking the chain. They are consumed
 * lazily -- on the next day the goal is met -- rather than at midnight, because
 * there is no server to run a midnight job.
 */

import type { StreakState } from '../types/user.js';
import { addDaysToKey, daysBetweenKeys, localDateKey } from '../util/time.js';

export const MAX_FREEZES = 2;

export function createStreak(): StreakState {
  return { current: 0, longest: 0, lastGoalDate: null, freezes: 0, history: [] };
}

/**
 * The streak as it should be *displayed* now.
 *
 * Distinct from `state.current`, which is the value as of the last day the goal
 * was met. If the learner has since missed days beyond their freezes, the chain
 * is already broken even though nothing has written to storage.
 */
export function effectiveStreak(streak: StreakState, today: string): number {
  if (streak.lastGoalDate === null) return 0;
  const gap = daysBetweenKeys(streak.lastGoalDate, today);
  // Goal met today, or met yesterday and today is still in play.
  if (gap <= 1) return streak.current;
  const missedDays = gap - 1;
  return streak.freezes >= missedDays ? streak.current : 0;
}

/** True when the goal was last met yesterday: the streak needs saving today. */
export function streakAtRisk(streak: StreakState, today: string): boolean {
  if (streak.lastGoalDate === null) return false;
  return daysBetweenKeys(streak.lastGoalDate, today) === 1;
}

/** True when the goal has already been met today. */
export function goalMetToday(streak: StreakState, today: string): boolean {
  return streak.lastGoalDate === today;
}

export interface StreakAdvance {
  streak: StreakState;
  /** True when this call extended the streak rather than being a no-op. */
  extended: boolean;
  /** Freezes spent covering missed days. */
  freezesUsed: number;
  /** True when the chain was broken and had to restart at 1. */
  broken: boolean;
  /** True when this call set a new personal best. */
  newRecord: boolean;
}

/**
 * Record an active day: one finished lesson or practice extends the streak.
 * Idempotent within a day.
 */
export function recordGoalMet(streak: StreakState, today: string): StreakAdvance {
  if (streak.lastGoalDate === today) {
    return { streak, extended: false, freezesUsed: 0, broken: false, newRecord: false };
  }

  let current: number;
  let freezes = streak.freezes;
  let freezesUsed = 0;
  let broken = false;

  if (streak.lastGoalDate === null) {
    current = 1;
  } else {
    const gap = daysBetweenKeys(streak.lastGoalDate, today);
    if (gap === 1) {
      current = streak.current + 1;
    } else {
      const missedDays = gap - 1;
      if (freezes >= missedDays) {
        freezes -= missedDays;
        freezesUsed = missedDays;
        current = streak.current + 1;
      } else {
        broken = true;
        current = 1;
      }
    }
  }

  const longest = Math.max(streak.longest, current);
  const newRecord = longest > streak.longest;

  return {
    streak: {
      current,
      longest,
      lastGoalDate: today,
      freezes,
      // Keep a year of history for the calendar; older entries are not shown.
      history: [...streak.history.filter((d) => d !== today), today].slice(-400),
    },
    extended: true,
    freezesUsed,
    broken,
    newRecord,
  };
}

export function grantFreeze(streak: StreakState): StreakState {
  if (streak.freezes >= MAX_FREEZES) return streak;
  return { ...streak, freezes: streak.freezes + 1 };
}

/** Date keys for the last `days` days, oldest first, for the calendar strip. */
export function recentDays(today: string, days: number): string[] {
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i -= 1) out.push(addDaysToKey(today, -i));
  return out;
}

/** Convenience wrapper for callers that have a Date rather than a key. */
export function todayKey(now: Date): string {
  return localDateKey(now);
}
