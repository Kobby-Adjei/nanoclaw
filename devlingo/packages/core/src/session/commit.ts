/**
 * Committing a finished session into learner state.
 *
 * This is the one place where a session's outcome becomes permanent, and the
 * ordering of the steps matters:
 *
 *  1. Card reviews are committed *even for a failed session*. The learner did
 *     the retrieval; what we learned about their memory is true regardless of
 *     whether they ran out of hearts, and throwing it away would mean a failed
 *     lesson taught the scheduler nothing.
 *  2. XP, node completion and streak credit require an actually finished
 *     session. Otherwise quitting at the last question would pay the same.
 *     Any finished session extends the streak -- one lesson a day keeps it
 *     alive, as in Duolingo. The daily XP goal is a separate, optional target;
 *     tying the streak to it would make a short day feel like a failure.
 *  3. The daily counter is rolled over before XP is added, so a session that
 *     straddles local midnight credits the correct day.
 */

import type { UserState, Achievement, NodeProgress } from '../types/user.js';
import type { ContentIndex } from '../types/content.js';
import type { Rng } from '../util/random.js';
import { reviewCard, cardStrength, type Rating } from '../srs/fsrs.js';
import { ensureCards } from '../srs/scheduler.js';
import { computeSessionXp, dailyGoalProgress, type XpBreakdown } from '../gamification/xp.js';
import { earnHeart, loseHeart, regenerateHearts } from '../gamification/hearts.js';
import { recordGoalMet, type StreakAdvance } from '../gamification/streak.js';
import { buildCohort, rolloverWeek, standing, type LeagueStanding } from '../gamification/leagues.js';
import {
  applyQuestProgress,
  refreshQuests,
  refreshAchievements,
  unclaimedQuests,
  type DerivedMetrics,
} from '../gamification/quests.js';
import { completeNode } from './progress.js';
import { summarize, type SessionState, type SessionSummary } from './machine.js';
import { localDateKey } from '../util/time.js';
import { activeBoost, applyChestReward, type ChestReward } from '../gamification/chests.js';

/** Stability (days) at which a concept counts as mastered. */
const MASTERY_STABILITY_DAYS = 21;
const MASTERY_MIN_REPS = 3;

export function deriveMetrics(user: UserState): DerivedMetrics {
  let conceptsMastered = 0;
  for (const card of Object.values(user.cards)) {
    if (card.reps >= MASTERY_MIN_REPS && card.stability >= MASTERY_STABILITY_DAYS) {
      conceptsMastered += 1;
    }
  }
  return {
    conceptsMastered,
    perfectLessons: user.perfectLessons,
    bestCombo: user.bestCombo,
    designCorrect: user.kindStats.design_build?.correct ?? 0,
    codeWriteCorrect: user.kindStats.code_write?.correct ?? 0,
  };
}

export interface CommitRewards {
  summary: SessionSummary;
  xp: XpBreakdown;
  /** Null when the session did not finish. */
  streakAdvance: StreakAdvance | null;
  /** True when this session is what pushed the learner over today's goal. */
  goalReachedNow: boolean;
  leagueStanding: LeagueStanding;
  /** Achievement tiers unlocked by this session, for the badge animation. */
  newAchievements: Array<{ id: string; tier: number; level: number }>;
  /** Quests that became claimable. */
  questsCompleted: string[];
  /** Hearts refunded, e.g. for clearing a practice run. */
  heartsEarned: number;
  /** Per-concept scheduling results, for the "next review in N days" readout. */
  scheduled: Array<{ conceptId: string; intervalDays: number; strength: number }>;
}

export interface CommitResult {
  user: UserState;
  rewards: CommitRewards;
}

/**
 * Fold a session into user state, returning new state plus everything the
 * lesson-complete screen needs to animate.
 */
export function commitSession(
  user: UserState,
  session: SessionState,
  index: ContentIndex,
  now: Date,
  rng: Rng,
): CommitResult {
  const summary = summarize(session, now);
  const finished = session.status === 'complete';
  const today = localDateKey(now);

  // Work on a shallow clone; nested structures are replaced, never mutated in place.
  const next: UserState = {
    ...user,
    cards: { ...user.cards },
    nodes: { ...user.nodes },
    kindStats: { ...user.kindStats },
  };

  // --- 1. Card reviews (always) -------------------------------------------
  const scheduled: CommitRewards['scheduled'] = [];
  // Apply each answer in order. A requeued exercise answered right after being
  // missed produces two reviews, which is correct: both were real retrievals.
  for (const answer of session.answers) {
    ensureCards(next, answer.conceptIds, now);
    for (const conceptId of answer.conceptIds) {
      const card = next.cards[conceptId];
      if (!card) continue;
      const outcome = reviewCard(card, answer.rating as Rating, now, rng);
      next.cards[conceptId] = outcome.card;
      scheduled.push({
        conceptId,
        intervalDays: outcome.intervalDays,
        strength: cardStrength(outcome.card, now),
      });
    }
  }

  // --- 2. Accuracy stats per exercise kind --------------------------------
  for (const answer of session.answers) {
    if (!answer.firstAttempt) continue;
    const exercise = index.exerciseById.get(answer.exerciseId);
    if (!exercise) continue;
    const previous = next.kindStats[exercise.kind] ?? { seen: 0, correct: 0 };
    next.kindStats[exercise.kind] = {
      seen: previous.seen + 1,
      correct: previous.correct + (answer.correct ? 1 : 0),
    };
  }

  // --- 3. Hearts ----------------------------------------------------------
  let hearts = regenerateHearts(next.hearts, now);
  // Count losses from the session's own log rather than diffing counts: hearts
  // may have regenerated while the lesson was open, which would skew a diff.
  const heartsLost = session.heartsUnlimited
    ? 0
    : session.answers.filter((a) => !a.correct).length;
  for (let i = 0; i < heartsLost; i += 1) hearts = loseHeart(hearts, now);
  let heartsEarned = 0;
  // Clearing a practice run buys back one heart: the escape hatch from an empty
  // bar is the behaviour we wanted anyway.
  if (finished && session.kind === 'practice' && hearts.count < hearts.max) {
    hearts = earnHeart(hearts);
    heartsEarned = 1;
  }
  next.hearts = hearts;

  // --- 4. Roll the day over before crediting XP ---------------------------
  if (next.todayDate !== today) {
    next.todayDate = today;
    next.todayXp = 0;
  }
  next.quests = refreshQuests(next.quests, today);

  // --- 5. XP, node completion, streak (finished sessions only) ------------
  const xp: XpBreakdown = finished
    ? computeSessionXp({
        kind: session.kind,
        mistakes: summary.mistakes,
        maxCombo: summary.maxCombo,
      })
    : { items: [], total: 0 };
  // A chest boost multiplies everything this session earned, as its own line item.
  const boost = finished ? activeBoost(user, now) : null;
  if (boost && xp.total > 0) {
    const extra = Math.round(xp.total * (boost.multiplier - 1));
    xp.items.push({ label: `XP boost ×${boost.multiplier}`, xp: extra, icon: 'bolt' });
    xp.total += extra;
  }

  const goalBefore = dailyGoalProgress(next.todayXp, next.dailyGoal) >= 1;

  if (finished) {
    next.totalXp += xp.total;
    next.todayXp += xp.total;
    next.bestCombo = Math.max(next.bestCombo, summary.maxCombo);

    if (session.kind === 'lesson') {
      next.lessonsCompleted += 1;
      if (summary.perfect) next.perfectLessons += 1;
    }

    if (session.nodeId) {
      const progress: NodeProgress = completeNode(next, session.nodeId, summary.accuracy, now);
      next.nodes[session.nodeId] = progress;
    }
  }

  const goalAfter = dailyGoalProgress(next.todayXp, next.dailyGoal) >= 1;
  const goalReachedNow = !goalBefore && goalAfter;

  let streakAdvance: StreakAdvance | null = null;
  if (finished) {
    streakAdvance = recordGoalMet(next.streak, today);
    next.streak = streakAdvance.streak;
  }

  // --- 6. League ----------------------------------------------------------
  const rolled = rolloverWeek(next.league, now, next.name, next.avatar);
  next.league = rolled.league;
  if (finished) next.league = { ...next.league, weeklyXp: next.league.weeklyXp + xp.total };
  next.league = {
    ...next.league,
    cohort: buildCohort(
      next.league.tier,
      next.league.weekStart,
      now,
      next.league.weeklyXp,
      next.name,
      next.avatar,
    ),
  };
  const leagueStanding = standing(next.league.cohort);

  // --- 7. Quests ----------------------------------------------------------
  const claimableBefore = new Set(unclaimedQuests(next.quests).map((q) => q.id));
  next.quests = applyQuestProgress(next.quests, {
    xpEarned: finished ? xp.total : 0,
    lessonsCompleted: finished && session.kind === 'lesson' ? 1 : 0,
    perfectLessons: finished && summary.perfect && session.kind === 'lesson' ? 1 : 0,
    cardsReviewed: summary.conceptsReviewed.length,
    bestComboRun: summary.maxCombo,
  });
  const questsCompleted = unclaimedQuests(next.quests)
    .filter((q) => !claimableBefore.has(q.id))
    .map((q) => q.id);

  // --- 8. Achievements ----------------------------------------------------
  const { achievements, newlyUnlockedTiers } = refreshAchievements(next, deriveMetrics(next));
  next.achievements = achievements as Achievement[];

  return {
    user: next,
    rewards: {
      summary,
      xp,
      streakAdvance,
      goalReachedNow,
      leagueStanding,
      newAchievements: newlyUnlockedTiers,
      questsCompleted,
      heartsEarned,
      scheduled,
    },
  };
}

/** Collect a finished quest's XP reward. */
export function claimQuest(user: UserState, questId: string, now: Date): UserState {
  const quest = user.quests.find((q) => q.id === questId);
  if (!quest || quest.claimed || quest.progress < quest.target) return user;
  const today = localDateKey(now);
  const todayXp = user.todayDate === today ? user.todayXp + quest.xpReward : quest.xpReward;
  return {
    ...user,
    totalXp: user.totalXp + quest.xpReward,
    todayXp,
    todayDate: today,
    league: { ...user.league, weeklyXp: user.league.weeklyXp + quest.xpReward },
    quests: user.quests.map((q) => (q.id === questId ? { ...q, claimed: true } : q)),
  };
}

/**
 * Claim a finished quest by opening its chest: the quest is marked claimed and
 * the chest's reward (rolled by the caller, after the upgrade taps) is applied.
 */
export function claimQuestChest(user: UserState, questId: string, reward: ChestReward, now: Date): UserState {
  const quest = user.quests.find((q) => q.id === questId);
  if (!quest || quest.claimed || quest.progress < quest.target) return user;
  const claimed = { ...user, quests: user.quests.map((q) => (q.id === questId ? { ...q, claimed: true } : q)) };
  return applyChestReward(claimed, reward, now);
}

/** Open a chest node on the path with the reward it rolled. */
export function openChestNode(user: UserState, nodeId: string, reward: ChestReward, now: Date): UserState {
  if (user.nodes[nodeId]?.complete) return user;
  const opened = { ...user, nodes: { ...user.nodes, [nodeId]: completeNode(user, nodeId, 1, now) } };
  return applyChestReward(opened, reward, now);
}

/** Award a chest node's XP. Chests have no exercises, just a reward tap. */
export function openChest(
  user: UserState,
  nodeId: string,
  xpAmount: number,
  now: Date,
): UserState {
  if (user.nodes[nodeId]?.complete) return user;
  const today = localDateKey(now);
  const todayXp = user.todayDate === today ? user.todayXp + xpAmount : xpAmount;
  return {
    ...user,
    totalXp: user.totalXp + xpAmount,
    todayXp,
    todayDate: today,
    league: { ...user.league, weeklyXp: user.league.weeklyXp + xpAmount },
    nodes: { ...user.nodes, [nodeId]: completeNode(user, nodeId, 1, now) },
  };
}
