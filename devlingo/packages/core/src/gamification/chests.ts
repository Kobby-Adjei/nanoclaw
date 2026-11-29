/**
 * Reward chests and XP boosts.
 *
 * A chest starts at a rarity, and the learner gets three taps, each a chance
 * to upgrade it (common → rare → epic), before opening it. Rarer chests hold
 * better rewards: bonus XP, or an XP boost that multiplies everything earned
 * for the next few minutes. Pure and seeded, so every roll is testable.
 */

import type { UserState } from '../types/user.js';
import type { Rng } from '../util/random.js';
import { localDateKey } from '../util/time.js';

export type Rarity = 'common' | 'rare' | 'epic';

export const RARITIES: readonly Rarity[] = ['common', 'rare', 'epic'];

/** Taps the learner gets to try for an upgrade before opening. */
export const UPGRADE_CHANCES = 3;

/** Chance that one tap upgrades the chest one step. */
const UPGRADE_ODDS: Record<Rarity, number> = { common: 0.4, rare: 0.25, epic: 0 };

export type ChestReward =
  | { kind: 'xp'; amount: number }
  | { kind: 'boost'; multiplier: number; minutes: number };

export interface XpBoost {
  multiplier: number;
  /** ISO time the boost runs out. */
  until: string;
}

/** One upgrade tap: the same rarity, or one step up. */
export function rollUpgrade(rarity: Rarity, rng: Rng): Rarity {
  const i = RARITIES.indexOf(rarity);
  if (i >= RARITIES.length - 1) return rarity;
  return rng.next() < UPGRADE_ODDS[rarity] ? RARITIES[i + 1]! : rarity;
}

/** What a chest of this rarity holds. */
export function rollChestReward(rarity: Rarity, rng: Rng): ChestReward {
  const r = rng.next();
  switch (rarity) {
    case 'common':
      return { kind: 'xp', amount: 10 + Math.floor(r * 3) * 5 }; // 10, 15 or 20
    case 'rare':
      return r < 0.65 ? { kind: 'boost', multiplier: 1.5, minutes: 15 } : { kind: 'xp', amount: 30 };
    case 'epic':
      return r < 0.65 ? { kind: 'boost', multiplier: 2, minutes: 15 } : { kind: 'xp', amount: 60 };
  }
}

/** The boost running at `now`, if any. */
export function activeBoost(user: UserState, now: Date): XpBoost | null {
  const b = user.boost;
  return b && new Date(b.until).getTime() > now.getTime() ? b : null;
}

/** Credit a chest reward to the learner. */
export function applyChestReward(user: UserState, reward: ChestReward, now: Date): UserState {
  if (reward.kind === 'boost') {
    // A new boost never shortens or weakens one already running.
    const running = activeBoost(user, now);
    const until = new Date(now.getTime() + reward.minutes * 60_000).toISOString();
    const boost: XpBoost =
      running && running.multiplier > reward.multiplier
        ? running
        : { multiplier: reward.multiplier, until: running && running.until > until ? running.until : until };
    return { ...user, boost };
  }
  const today = localDateKey(now);
  return {
    ...user,
    totalXp: user.totalXp + reward.amount,
    todayXp: user.todayDate === today ? user.todayXp + reward.amount : reward.amount,
    todayDate: today,
    league: { ...user.league, weeklyXp: user.league.weeklyXp + reward.amount },
  };
}

/** The rarity a completed quest's chest starts at: harder quests start rarer. */
export function questChestRarity(xpReward: number): Rarity {
  return xpReward >= 20 ? 'rare' : 'common';
}
