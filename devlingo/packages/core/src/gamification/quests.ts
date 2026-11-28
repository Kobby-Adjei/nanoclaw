/**
 * Daily quests and achievements.
 *
 * Quests are short-horizon and reset nightly; achievements are long-horizon and
 * tier up forever. The pairing is deliberate -- quests give a reason to open the
 * app today, achievements give a reason to still be here in March.
 */

import type { Achievement, Quest, QuestKind, UserState } from '../types/user.js';
import { createRng, hashSeed } from '../util/random.js';

interface QuestTemplate {
  kind: QuestKind;
  /** Candidate targets; one is chosen per day. */
  targets: number[];
  describe: (target: number) => string;
  xpReward: number;
}

const QUEST_TEMPLATES: QuestTemplate[] = [
  {
    kind: 'earn_xp',
    targets: [20, 30, 40],
    describe: (t) => `Earn ${t} XP`,
    xpReward: 10,
  },
  {
    kind: 'complete_lessons',
    targets: [2, 3, 4],
    describe: (t) => `Complete ${t} lessons`,
    xpReward: 15,
  },
  {
    kind: 'perfect_lessons',
    targets: [1, 2],
    describe: (t) => `Finish ${t} ${t === 1 ? 'lesson' : 'lessons'} with no mistakes`,
    xpReward: 20,
  },
  {
    kind: 'review_cards',
    targets: [10, 15, 20],
    describe: (t) => `Review ${t} concepts`,
    xpReward: 15,
  },
  {
    kind: 'no_mistakes_streak',
    targets: [10, 15],
    describe: (t) => `Answer ${t} in a row correctly`,
    xpReward: 15,
  },
];

export const QUESTS_PER_DAY = 3;

/**
 * Deterministic daily quest set. Seeded from the date so the same day always
 * yields the same quests, which means a reload cannot reroll a hard one.
 */
export function generateDailyQuests(dateKey: string): Quest[] {
  const rng = createRng(hashSeed(`quests:${dateKey}`));
  const chosen = rng.sample(QUEST_TEMPLATES, QUESTS_PER_DAY);
  return chosen.map((template, i) => {
    const target = template.targets[rng.int(0, template.targets.length - 1)] ?? template.targets[0]!;
    return {
      id: `${dateKey}:${template.kind}:${i}`,
      kind: template.kind,
      description: template.describe(target),
      target,
      progress: 0,
      xpReward: template.xpReward,
      issuedDate: dateKey,
      claimed: false,
    };
  });
}

/** Replace the quest set when the day has turned over. */
export function refreshQuests(quests: Quest[], today: string): Quest[] {
  const stillToday = quests.length > 0 && quests.every((q) => q.issuedDate === today);
  return stillToday ? quests : generateDailyQuests(today);
}

export interface QuestEvent {
  xpEarned?: number;
  lessonsCompleted?: number;
  perfectLessons?: number;
  cardsReviewed?: number;
  /** The best correct-answer run in the session that just finished. */
  bestComboRun?: number;
}

/** Fold a session's results into quest progress. Returns the updated quests. */
export function applyQuestProgress(quests: Quest[], event: QuestEvent): Quest[] {
  return quests.map((quest) => {
    let delta = 0;
    switch (quest.kind) {
      case 'earn_xp':
        delta = event.xpEarned ?? 0;
        break;
      case 'complete_lessons':
        delta = event.lessonsCompleted ?? 0;
        break;
      case 'perfect_lessons':
        delta = event.perfectLessons ?? 0;
        break;
      case 'review_cards':
        delta = event.cardsReviewed ?? 0;
        break;
      case 'no_mistakes_streak':
        // Not cumulative: this one tracks the best single run achieved.
        return {
          ...quest,
          progress: Math.min(quest.target, Math.max(quest.progress, event.bestComboRun ?? 0)),
        };
      default:
        return quest;
    }
    if (delta === 0) return quest;
    return { ...quest, progress: Math.min(quest.target, quest.progress + delta) };
  });
}

export function questComplete(quest: Quest): boolean {
  return quest.progress >= quest.target;
}

/** Quests finished but not yet collected, for the reward animation. */
export function unclaimedQuests(quests: Quest[]): Quest[] {
  return quests.filter((q) => questComplete(q) && !q.claimed);
}

// ---------------------------------------------------------------------------
// Achievements
// ---------------------------------------------------------------------------

interface AchievementDef {
  id: string;
  title: string;
  description: string;
  tiers: number[];
  icon: string;
  /** Pull the current metric out of user state. */
  measure: (user: UserState, derived: DerivedMetrics) => number;
}

export interface DerivedMetrics {
  conceptsMastered: number;
  perfectLessons: number;
  bestCombo: number;
  designCorrect: number;
  codeWriteCorrect: number;
}

const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: 'wildfire',
    title: 'Wildfire',
    description: 'Reach a long daily streak',
    tiers: [3, 7, 14, 30, 50, 100, 365],
    icon: 'flame',
    measure: (user) => user.streak.longest,
  },
  {
    id: 'sage',
    title: 'Sage',
    description: 'Earn XP',
    tiers: [100, 500, 1000, 2500, 5000, 10000],
    icon: 'bolt',
    measure: (user) => user.totalXp,
  },
  {
    id: 'scholar',
    title: 'Scholar',
    description: 'Master concepts',
    tiers: [10, 25, 50, 100, 200],
    icon: 'book',
    measure: (_user, derived) => derived.conceptsMastered,
  },
  {
    id: 'sharpshooter',
    title: 'Sharpshooter',
    description: 'Finish lessons with no mistakes',
    tiers: [1, 5, 10, 25, 50],
    icon: 'target',
    measure: (_user, derived) => derived.perfectLessons,
  },
  {
    id: 'champion',
    title: 'Champion',
    description: 'Complete lessons',
    tiers: [5, 20, 50, 100, 250],
    icon: 'trophy',
    measure: (user) => user.lessonsCompleted,
  },
  {
    id: 'architect',
    title: 'Architect',
    description: 'Solve system design builds',
    tiers: [3, 10, 25, 50],
    icon: 'blueprint',
    measure: (_user, derived) => derived.designCorrect,
  },
  {
    id: 'shipper',
    title: 'Shipper',
    description: 'Pass code-writing challenges',
    tiers: [3, 10, 25, 50],
    icon: 'terminal',
    measure: (_user, derived) => derived.codeWriteCorrect,
  },
];

export function createAchievements(): Achievement[] {
  return ACHIEVEMENT_DEFS.map((def) => ({
    id: def.id,
    title: def.title,
    description: def.description,
    tiers: def.tiers,
    value: 0,
    icon: def.icon,
  }));
}

/** Recompute every achievement's metric from current state. */
export function refreshAchievements(
  user: UserState,
  derived: DerivedMetrics,
): { achievements: Achievement[]; newlyUnlockedTiers: Array<{ id: string; tier: number; level: number }> } {
  const newlyUnlockedTiers: Array<{ id: string; tier: number; level: number }> = [];
  const achievements = ACHIEVEMENT_DEFS.map((def) => {
    const previous = user.achievements.find((a) => a.id === def.id);
    const value = def.measure(user, derived);
    const previousLevel = achievementLevel(previous?.tiers ?? def.tiers, previous?.value ?? 0);
    const level = achievementLevel(def.tiers, value);
    if (level > previousLevel) {
      newlyUnlockedTiers.push({ id: def.id, tier: def.tiers[level - 1] ?? 0, level });
    }
    return {
      id: def.id,
      title: def.title,
      description: def.description,
      tiers: def.tiers,
      value,
      icon: def.icon,
    };
  });
  return { achievements, newlyUnlockedTiers };
}

/** How many tiers of an achievement are unlocked at `value`. */
export function achievementLevel(tiers: readonly number[], value: number): number {
  let level = 0;
  for (const tier of tiers) if (value >= tier) level += 1;
  return level;
}

/** Progress toward the next tier, 0-1. Returns 1 when fully maxed. */
export function achievementProgress(achievement: Achievement): number {
  const level = achievementLevel(achievement.tiers, achievement.value);
  if (level >= achievement.tiers.length) return 1;
  const floor = level === 0 ? 0 : (achievement.tiers[level - 1] ?? 0);
  const ceiling = achievement.tiers[level] ?? 1;
  if (ceiling === floor) return 1;
  return Math.min(1, Math.max(0, (achievement.value - floor) / (ceiling - floor)));
}
