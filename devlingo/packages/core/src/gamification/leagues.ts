/**
 * Leagues.
 *
 * Duolingo's leaderboard works because of relative standing against a small,
 * comparable cohort -- thirty people, one week, top promote and bottom demote.
 *
 * There is no server here, so the cohort is simulated. The honest way to do that
 * is to make the simulation *deterministic from the week's seed*: rivals' totals
 * are a pure function of (weekStart, tier, rival index, days elapsed), so they
 * climb steadily through the week, never jump around between renders, and cannot
 * be gamed by reloading. The learner is told these are pace-setters, not people.
 */

import type { LeagueState, LeagueTier } from '../types/user.js';
import { createRng, hashSeed } from '../util/random.js';
import { daysBetweenKeys, weekStartKey, localDateKey } from '../util/time.js';

export const LEAGUE_TIERS: readonly LeagueTier[] = [
  'bronze',
  'silver',
  'gold',
  'sapphire',
  'ruby',
  'emerald',
  'diamond',
];

export const LEAGUE_META: Record<
  LeagueTier,
  { name: string; color: string; icon: string }
> = {
  bronze: { name: 'Bronze', color: '#CD7F32', icon: 'shield' },
  silver: { name: 'Silver', color: '#9FB4C7', icon: 'shield' },
  gold: { name: 'Gold', color: '#FFC800', icon: 'shield' },
  sapphire: { name: 'Sapphire', color: '#1CB0F6', icon: 'gem' },
  ruby: { name: 'Ruby', color: '#FF4B4B', icon: 'gem' },
  emerald: { name: 'Emerald', color: '#58CC02', icon: 'gem' },
  diamond: { name: 'Diamond', color: '#A560F0', icon: 'crown' },
};

export const COHORT_SIZE = 30;
/** Finish this high and you move up a tier. */
export const PROMOTION_SLOTS = 7;
/** Finish this low and you move down. */
export const DEMOTION_SLOTS = 5;

const RIVAL_NAMES = [
  'Ada', 'Linus', 'Grace', 'Ken', 'Barbara', 'Dennis', 'Margaret', 'Alan',
  'Radia', 'Guido', 'Katherine', 'Tim', 'Anita', 'Vint', 'Shafi', 'Donald',
  'Frances', 'Bjarne', 'Jean', 'Edsger', 'Leslie', 'Hedy', 'Claude', 'Sophie',
  'Yukihiro', 'Carol', 'Rasmus', 'Joan', 'Brendan', 'Evelyn', 'Niklaus', 'Lynn',
  'James', 'Marissa', 'Satoshi', 'Elena',
];

const AVATARS = ['🦊', '🐼', '🦉', '🐙', '🦁', '🐸', '🦜', '🐺', '🦝', '🐨', '🦫', '🐧'];

/**
 * Daily XP pace for one rival, in XP per day.
 *
 * The spread is intentional: a cohort where everyone earns the same amount is
 * not a leaderboard. Index 0 is the keenest, so the learner always has someone
 * plausibly ahead and someone plausibly behind.
 */
function rivalPace(seed: number, index: number, tier: LeagueTier): number {
  const rng = createRng(seed + index * 7919);
  const tierIndex = LEAGUE_TIERS.indexOf(tier);
  // Higher tiers are more competitive, which is what makes promotion mean something.
  const tierFloor = 8 + tierIndex * 4;
  const keenness = 1 - index / COHORT_SIZE;
  const base = tierFloor + keenness * (26 + tierIndex * 6);
  // +/-30% personality, fixed for the week.
  return base * (0.7 + rng.next() * 0.6);
}

export function createLeague(now: Date): LeagueState {
  const weekStart = weekStartKey(now);
  return {
    tier: 'bronze',
    weeklyXp: 0,
    weekStart,
    cohort: buildCohort('bronze', weekStart, now, 0),
  };
}

/**
 * Build the cohort as of `now`, with the learner's own row included.
 * Pure in (tier, weekStart, now, userXp), so it is safe to call on every render.
 */
export function buildCohort(
  tier: LeagueTier,
  weekStart: string,
  now: Date,
  userXp: number,
  userName = 'You',
  userAvatar = '🧑‍💻',
): LeagueState['cohort'] {
  const seed = hashSeed(`${weekStart}:${tier}`);
  const rng = createRng(seed);
  const names = rng.shuffle(RIVAL_NAMES).slice(0, COHORT_SIZE - 1);
  // Fractional days into the week, so rivals climb smoothly rather than in steps.
  const elapsed = Math.min(
    7,
    Math.max(
      0,
      daysBetweenKeys(weekStart, localDateKey(now)) +
        (now.getHours() * 60 + now.getMinutes()) / 1440,
    ),
  );

  const rivals = names.map((name, i) => ({
    name,
    xp: Math.round(rivalPace(seed, i, tier) * elapsed),
    avatar: AVATARS[(hashSeed(name) + i) % AVATARS.length] ?? '🦊',
  }));

  return [...rivals, { name: userName, xp: userXp, avatar: userAvatar, isUser: true }].sort(
    (a, b) => b.xp - a.xp,
  );
}

export interface LeagueStanding {
  /** 1-indexed position in the cohort. */
  rank: number;
  zone: 'promotion' | 'safe' | 'demotion';
  /** XP needed to reach the promotion zone, or 0 if already there. */
  xpToPromotion: number;
}

export function standing(cohort: LeagueState['cohort']): LeagueStanding {
  const sorted = [...cohort].sort((a, b) => b.xp - a.xp);
  const rank = sorted.findIndex((row) => row.isUser) + 1;
  const zone: LeagueStanding['zone'] =
    rank <= PROMOTION_SLOTS
      ? 'promotion'
      : rank > sorted.length - DEMOTION_SLOTS
        ? 'demotion'
        : 'safe';

  const userXp = sorted.find((row) => row.isUser)?.xp ?? 0;
  const cutoff = sorted[PROMOTION_SLOTS - 1]?.xp ?? 0;
  return {
    rank: rank === 0 ? sorted.length : rank,
    zone,
    xpToPromotion: zone === 'promotion' ? 0 : Math.max(0, cutoff - userXp + 1),
  };
}

export interface WeekRollover {
  league: LeagueState;
  /** Set when the week actually turned over, for the results modal. */
  result?: {
    previousTier: LeagueTier;
    newTier: LeagueTier;
    rank: number;
    outcome: 'promoted' | 'stayed' | 'demoted';
    finalXp: number;
  };
}

/**
 * Settle the week if it has ended, and start a fresh one.
 * Call on load; a no-op when still inside the same week.
 */
export function rolloverWeek(
  league: LeagueState,
  now: Date,
  userName = 'You',
  userAvatar = '🧑‍💻',
): WeekRollover {
  const currentWeek = weekStartKey(now);
  if (currentWeek === league.weekStart) return { league };

  // Settle using the cohort as it stood at the end of the finished week.
  const endOfWeek = new Date(now.getTime());
  const finalCohort = buildCohort(
    league.tier,
    league.weekStart,
    endOfWeek,
    league.weeklyXp,
    userName,
    userAvatar,
  );
  const place = standing(finalCohort);
  const tierIndex = LEAGUE_TIERS.indexOf(league.tier);

  let newTier = league.tier;
  let outcome: 'promoted' | 'stayed' | 'demoted' = 'stayed';
  if (place.zone === 'promotion' && tierIndex < LEAGUE_TIERS.length - 1) {
    newTier = LEAGUE_TIERS[tierIndex + 1] as LeagueTier;
    outcome = 'promoted';
  } else if (place.zone === 'demotion' && tierIndex > 0) {
    newTier = LEAGUE_TIERS[tierIndex - 1] as LeagueTier;
    outcome = 'demoted';
  }

  return {
    league: {
      tier: newTier,
      weeklyXp: 0,
      weekStart: currentWeek,
      cohort: buildCohort(newTier, currentWeek, now, 0, userName, userAvatar),
    },
    result: {
      previousTier: league.tier,
      newTier,
      rank: place.rank,
      outcome,
      finalXp: league.weeklyXp,
    },
  };
}
