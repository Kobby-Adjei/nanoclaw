/** Creating and migrating learner state. */

import type { UserState } from './types/user.js';
import { SCHEMA_VERSION } from './types/user.js';
import { createHearts, regenerateHearts } from './gamification/hearts.js';
import { createStreak } from './gamification/streak.js';
import { createLeague, rolloverWeek, buildCohort, type WeekRollover } from './gamification/leagues.js';
import { createAchievements, generateDailyQuests, refreshQuests } from './gamification/quests.js';
import { localDateKey } from './util/time.js';
import { DAILY_GOALS } from './gamification/xp.js';

export function createUser(input: {
  name?: string;
  avatar?: string;
  activeTrackId: string;
  dailyGoal?: number;
  now: Date;
}): UserState {
  const today = localDateKey(input.now);
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: input.now.toISOString(),
    name: input.name ?? 'You',
    avatar: input.avatar ?? '🧑‍💻',
    activeTrackId: input.activeTrackId,
    enrolledTrackIds: [input.activeTrackId],
    totalXp: 0,
    dailyGoal: input.dailyGoal ?? DAILY_GOALS[1].xp,
    todayXp: 0,
    todayDate: today,
    hearts: createHearts(),
    streak: createStreak(),
    league: createLeague(input.now),
    cards: {},
    nodes: {},
    quests: generateDailyQuests(today),
    achievements: createAchievements(),
    kindStats: {},
    lessonsCompleted: 0,
    perfectLessons: 0,
    bestCombo: 0,
    settings: { sound: true, haptics: true, reducedMotion: false },
  };
}

/**
 * Bring a persisted record up to the current schema.
 *
 * Storage is the learner's own browser, so there is no migration window and no
 * way to backfill server-side: every field added after v1 has to tolerate being
 * absent. Unknown future versions are returned untouched rather than mangled.
 */
export function migrateUser(raw: unknown, now: Date, fallbackTrackId: string): UserState {
  if (typeof raw !== 'object' || raw === null) {
    return createUser({ activeTrackId: fallbackTrackId, now });
  }
  const base = createUser({ activeTrackId: fallbackTrackId, now });
  const stored = raw as Partial<UserState>;

  return {
    ...base,
    ...stored,
    schemaVersion: SCHEMA_VERSION,
    // Nested objects need per-field defaulting, not a shallow spread.
    hearts: { ...base.hearts, ...stored.hearts },
    streak: { ...base.streak, ...stored.streak },
    league: { ...base.league, ...stored.league },
    settings: { ...base.settings, ...stored.settings },
    cards: stored.cards ?? {},
    nodes: stored.nodes ?? {},
    kindStats: stored.kindStats ?? {},
    achievements:
      stored.achievements && stored.achievements.length > 0
        ? stored.achievements
        : base.achievements,
    quests: stored.quests ?? base.quests,
    perfectLessons: stored.perfectLessons ?? 0,
    bestCombo: stored.bestCombo ?? 0,
  };
}

/**
 * Apply everything that depends only on the passage of time: heart
 * regeneration, daily counter rollover, quest refresh and league week rollover.
 * Call once on load, and again whenever the app returns to the foreground.
 *
 * Returns any league result so the client can show the end-of-week modal.
 */
export function refreshOnLoad(user: UserState, now: Date): { user: UserState; leagueResult?: WeekRollover['result'] } {
  const today = localDateKey(now);
  const rolled = rolloverWeek(user.league, now, user.name, user.avatar);
  const league = {
    ...rolled.league,
    cohort: buildCohort(
      rolled.league.tier,
      rolled.league.weekStart,
      now,
      rolled.league.weeklyXp,
      user.name,
      user.avatar,
    ),
  };
  const next: UserState = {
    ...user,
    hearts: regenerateHearts(user.hearts, now),
    todayDate: today,
    todayXp: user.todayDate === today ? user.todayXp : 0,
    quests: refreshQuests(user.quests, today),
    league,
  };
  return rolled.result ? { user: next, leagueResult: rolled.result } : { user: next };
}
