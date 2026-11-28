/**
 * XP economics.
 *
 * The numbers are tuned so that a focused ten minutes clears the default daily
 * goal and a distracted two minutes does not. XP is awarded per *session*, not
 * per answer -- awarding per answer makes abandoning a lesson halfway through a
 * rational strategy, which is exactly the habit the app should not teach.
 */

export const XP_PER_LESSON = 10;
/** Bonus for clearing a lesson without a single mistake. */
export const XP_PERFECT_BONUS = 5;
/** Practice is worth less than new material, but never zero. */
export const XP_PER_PRACTICE = 7;
/** Awarded for clearing a practice run with no mistakes. */
export const XP_PRACTICE_PERFECT_BONUS = 3;
/** A long correct streak inside one session. */
export const XP_COMBO_BONUS = 3;
export const COMBO_BONUS_THRESHOLD = 8;

/** Daily goal presets, mirroring Duolingo's four tiers. */
export const DAILY_GOALS = [
  { xp: 10, label: 'Casual', description: '1 lesson a day' },
  { xp: 20, label: 'Regular', description: '2 lessons a day' },
  { xp: 30, label: 'Serious', description: '3 lessons a day' },
  { xp: 50, label: 'Intense', description: '5 lessons a day' },
] as const;

export interface XpBreakdown {
  /** Line items, shown one per row on the lesson-complete screen. */
  items: Array<{ label: string; xp: number; icon: string }>;
  total: number;
}

export function computeSessionXp(input: {
  kind: 'lesson' | 'practice';
  mistakes: number;
  maxCombo: number;
}): XpBreakdown {
  const items: XpBreakdown['items'] = [];
  const isLesson = input.kind === 'lesson';

  items.push({
    label: isLesson ? 'Lesson complete' : 'Practice complete',
    xp: isLesson ? XP_PER_LESSON : XP_PER_PRACTICE,
    icon: 'bolt',
  });

  if (input.mistakes === 0) {
    items.push({
      label: 'No mistakes',
      xp: isLesson ? XP_PERFECT_BONUS : XP_PRACTICE_PERFECT_BONUS,
      icon: 'target',
    });
  }

  if (input.maxCombo >= COMBO_BONUS_THRESHOLD) {
    items.push({
      label: `${input.maxCombo} in a row`,
      xp: XP_COMBO_BONUS,
      icon: 'flame',
    });
  }

  return { items, total: items.reduce((sum, item) => sum + item.xp, 0) };
}

/** Progress toward today's goal, clamped to 1. */
export function dailyGoalProgress(todayXp: number, dailyGoal: number): number {
  if (dailyGoal <= 0) return 1;
  return Math.min(1, todayXp / dailyGoal);
}
