import { describe, it, expect } from 'vitest';
import {
  createStreak, recordGoalMet, effectiveStreak, streakAtRisk, grantFreeze,
  createHearts, loseHeart, regenerateHearts, earnHeart, msUntilNextHeart, HEART_REGEN_MS,
  buildCohort, standing, rolloverWeek, createLeague, COHORT_SIZE,
  generateDailyQuests, applyQuestProgress, refreshQuests,
  achievementLevel, achievementProgress,
  computeSessionXp, weekStartKey,
} from '../src/index.js';

describe('streaks', () => {
  it('starts at 1 on the first goal met', () => {
    const { streak, extended } = recordGoalMet(createStreak(), '2026-03-01');
    expect(streak.current).toBe(1);
    expect(extended).toBe(true);
  });

  it('extends on consecutive days', () => {
    let s = createStreak();
    for (const day of ['2026-03-01', '2026-03-02', '2026-03-03']) s = recordGoalMet(s, day).streak;
    expect(s.current).toBe(3);
    expect(s.longest).toBe(3);
  });

  it('is idempotent within a day', () => {
    const once = recordGoalMet(createStreak(), '2026-03-01').streak;
    const twice = recordGoalMet(once, '2026-03-01');
    expect(twice.streak.current).toBe(1);
    expect(twice.extended).toBe(false);
  });

  it('breaks after a missed day with no freeze', () => {
    let s = recordGoalMet(createStreak(), '2026-03-01').streak;
    s = recordGoalMet(s, '2026-03-02').streak;
    const result = recordGoalMet(s, '2026-03-04');
    expect(result.broken).toBe(true);
    expect(result.streak.current).toBe(1);
    expect(result.streak.longest).toBe(2);
  });

  it('spends a freeze to cover one missed day', () => {
    let s = recordGoalMet(createStreak(), '2026-03-01').streak;
    s = grantFreeze(s);
    const result = recordGoalMet(s, '2026-03-03');
    expect(result.broken).toBe(false);
    expect(result.freezesUsed).toBe(1);
    expect(result.streak.current).toBe(2);
    expect(result.streak.freezes).toBe(0);
  });

  it('does not let one freeze cover two missed days', () => {
    let s = grantFreeze(recordGoalMet(createStreak(), '2026-03-01').streak);
    const result = recordGoalMet(s, '2026-03-04');
    expect(result.broken).toBe(true);
    expect(result.streak.freezes).toBe(1); // unspent, since it could not save the chain
  });

  it('displays the streak as alive until a full day is missed', () => {
    const s = recordGoalMet(createStreak(), '2026-03-01').streak;
    expect(effectiveStreak(s, '2026-03-01')).toBe(1);
    expect(effectiveStreak(s, '2026-03-02')).toBe(1); // still time today
    expect(effectiveStreak(s, '2026-03-03')).toBe(0); // missed the 2nd entirely
  });

  it('flags the streak at risk the day after it was last met', () => {
    const s = recordGoalMet(createStreak(), '2026-03-01').streak;
    expect(streakAtRisk(s, '2026-03-01')).toBe(false);
    expect(streakAtRisk(s, '2026-03-02')).toBe(true);
  });

  it('handles month and year boundaries', () => {
    let s = recordGoalMet(createStreak(), '2026-12-31').streak;
    s = recordGoalMet(s, '2027-01-01').streak;
    expect(s.current).toBe(2);
    let leap = recordGoalMet(createStreak(), '2028-02-28').streak;
    leap = recordGoalMet(leap, '2028-02-29').streak;
    leap = recordGoalMet(leap, '2028-03-01').streak;
    expect(leap.current).toBe(3);
  });

  it('caps freezes at two', () => {
    const s = grantFreeze(grantFreeze(grantFreeze(createStreak())));
    expect(s.freezes).toBe(2);
  });
});

describe('hearts', () => {
  const now = new Date('2026-03-01T10:00:00Z');

  it('starts the regen clock on the first heart lost', () => {
    const h = loseHeart(createHearts(), now);
    expect(h.count).toBe(4);
    expect(new Date(h.nextRegenAt!).getTime()).toBe(now.getTime() + HEART_REGEN_MS);
  });

  it('does not restart the clock on subsequent losses', () => {
    const first = loseHeart(createHearts(), now);
    const second = loseHeart(first, new Date(now.getTime() + 60_000));
    expect(second.nextRegenAt).toBe(first.nextRegenAt);
  });

  it('regenerates multiple hearts across a long absence', () => {
    let h = createHearts();
    for (let i = 0; i < 5; i += 1) h = loseHeart(h, now);
    expect(h.count).toBe(0);
    const later = new Date(now.getTime() + HEART_REGEN_MS * 3 + 1000);
    const regen = regenerateHearts(h, later);
    expect(regen.count).toBe(3);
    expect(regen.nextRegenAt).not.toBeNull();
  });

  it('stops at max and clears the clock', () => {
    const h = loseHeart(createHearts(), now);
    const regen = regenerateHearts(h, new Date(now.getTime() + HEART_REGEN_MS * 10));
    expect(regen.count).toBe(5);
    expect(regen.nextRegenAt).toBeNull();
  });

  it('never goes below zero', () => {
    let h = createHearts();
    for (let i = 0; i < 9; i += 1) h = loseHeart(h, now);
    expect(h.count).toBe(0);
  });

  it('ignores losses when unlimited', () => {
    const h = loseHeart({ ...createHearts(), unlimited: true }, now);
    expect(h.count).toBe(5);
  });

  it('earns a heart back and clears the clock when that fills the bar', () => {
    const h = earnHeart(loseHeart(createHearts(), now));
    expect(h.count).toBe(5);
    expect(h.nextRegenAt).toBeNull();
  });

  it('reports time until next heart', () => {
    const h = loseHeart(createHearts(), now);
    expect(msUntilNextHeart(h, new Date(now.getTime() + 1000))).toBe(HEART_REGEN_MS - 1000);
    expect(msUntilNextHeart(createHearts(), now)).toBe(0);
  });
});

describe('leagues', () => {
  const monday = new Date(2026, 2, 2, 9, 0); // Mon 2 Mar 2026, local

  it('produces a full cohort including the user', () => {
    const cohort = buildCohort('bronze', weekStartKey(monday), monday, 0);
    expect(cohort).toHaveLength(COHORT_SIZE);
    expect(cohort.filter((r) => r.isUser)).toHaveLength(1);
  });

  it('is deterministic for the same inputs', () => {
    const a = buildCohort('gold', weekStartKey(monday), monday, 50);
    const b = buildCohort('gold', weekStartKey(monday), monday, 50);
    expect(a).toEqual(b);
  });

  it('rivals climb as the week progresses', () => {
    const week = weekStartKey(monday);
    const total = (d: Date) =>
      buildCohort('silver', week, d, 0).filter((r) => !r.isUser).reduce((s, r) => s + r.xp, 0);
    const later = new Date(monday.getTime() + 3 * 86_400_000);
    expect(total(later)).toBeGreaterThan(total(monday));
  });

  it('places a high-XP user in the promotion zone', () => {
    const late = new Date(monday.getTime() + 5 * 86_400_000);
    const s = standing(buildCohort('bronze', weekStartKey(monday), late, 100_000));
    expect(s.rank).toBe(1);
    expect(s.zone).toBe('promotion');
    expect(s.xpToPromotion).toBe(0);
  });

  it('places a zero-XP user late in the week in the demotion zone', () => {
    const late = new Date(monday.getTime() + 6 * 86_400_000);
    const s = standing(buildCohort('bronze', weekStartKey(monday), late, 0));
    expect(s.zone).toBe('demotion');
    expect(s.xpToPromotion).toBeGreaterThan(0);
  });

  it('promotes on rollover after a strong week', () => {
    const league = { ...createLeague(monday), weeklyXp: 100_000 };
    const nextWeek = new Date(monday.getTime() + 7 * 86_400_000);
    const { league: next, result } = rolloverWeek(league, nextWeek);
    expect(result?.outcome).toBe('promoted');
    expect(next.tier).toBe('silver');
    expect(next.weeklyXp).toBe(0);
  });

  it('does not demote below bronze', () => {
    const league = createLeague(monday);
    const { league: next, result } = rolloverWeek(league, new Date(monday.getTime() + 7 * 86_400_000));
    expect(next.tier).toBe('bronze');
    expect(result?.outcome).toBe('stayed');
  });

  it('is a no-op inside the same week', () => {
    const league = createLeague(monday);
    const { result } = rolloverWeek(league, new Date(monday.getTime() + 2 * 86_400_000));
    expect(result).toBeUndefined();
  });
});

describe('quests', () => {
  it('generates the same quests for the same day', () => {
    expect(generateDailyQuests('2026-03-01')).toEqual(generateDailyQuests('2026-03-01'));
  });

  it('generates three distinct quest kinds', () => {
    const kinds = generateDailyQuests('2026-03-01').map((q) => q.kind);
    expect(new Set(kinds).size).toBe(3);
  });

  it('accumulates progress and caps at the target', () => {
    const quests = generateDailyQuests('2026-03-01').map((q) => ({ ...q, kind: 'earn_xp' as const, target: 30 }));
    const after = applyQuestProgress(quests, { xpEarned: 50 });
    expect(after.every((q) => q.progress === 30)).toBe(true);
  });

  it('tracks best combo run rather than summing', () => {
    const [q] = generateDailyQuests('2026-03-01');
    const combo = { ...q!, kind: 'no_mistakes_streak' as const, target: 10, progress: 0 };
    const a = applyQuestProgress([combo], { bestComboRun: 6 });
    const b = applyQuestProgress(a, { bestComboRun: 4 });
    expect(b[0]!.progress).toBe(6);
  });

  it('refreshes on a new day only', () => {
    const today = generateDailyQuests('2026-03-01');
    expect(refreshQuests(today, '2026-03-01')).toBe(today);
    expect(refreshQuests(today, '2026-03-02')[0]!.issuedDate).toBe('2026-03-02');
  });
});

describe('achievements', () => {
  it('counts tiers reached', () => {
    expect(achievementLevel([3, 7, 14], 0)).toBe(0);
    expect(achievementLevel([3, 7, 14], 7)).toBe(2);
    expect(achievementLevel([3, 7, 14], 99)).toBe(3);
  });

  it('measures progress within the current tier', () => {
    const a = { id: 'x', title: '', description: '', icon: '', tiers: [10, 20], value: 15 };
    expect(achievementProgress(a)).toBeCloseTo(0.5);
    expect(achievementProgress({ ...a, value: 25 })).toBe(1);
  });
});

describe('xp', () => {
  it('awards a perfect bonus only with zero mistakes', () => {
    expect(computeSessionXp({ kind: 'lesson', mistakes: 0, maxCombo: 3 }).total).toBe(15);
    expect(computeSessionXp({ kind: 'lesson', mistakes: 1, maxCombo: 3 }).total).toBe(10);
  });

  it('awards a combo bonus for long runs', () => {
    const xp = computeSessionXp({ kind: 'lesson', mistakes: 0, maxCombo: 9 });
    expect(xp.items.map((i) => i.label)).toContain('9 in a row');
    expect(xp.total).toBe(18);
  });

  it('pays less for practice than for new material', () => {
    const practice = computeSessionXp({ kind: 'practice', mistakes: 1, maxCombo: 0 }).total;
    const lesson = computeSessionXp({ kind: 'lesson', mistakes: 1, maxCombo: 0 }).total;
    expect(practice).toBeLessThan(lesson);
  });
});
