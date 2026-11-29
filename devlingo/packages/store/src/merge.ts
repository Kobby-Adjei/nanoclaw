/**
 * Merge two copies of one learner's progress (two devices that synced).
 *
 * The rule is "nothing earned is ever lost": completed lessons, XP, streaks,
 * achievements and the latest review of every card survive from whichever
 * device has them. Preferences and transient state (name, settings, hearts,
 * the active course) follow the copy that was saved most recently.
 *
 * Pure and deterministic, so it is safe to run on every sync, in any order:
 * merging a state with itself, or merging twice, changes nothing.
 */

import type { CardState, NodeProgress, Quest, UserState } from '@devlingo/core';

const later = (a: string | null | undefined, b: string | null | undefined) => ((a ?? '') >= (b ?? '') ? a : b);

function mergeCard(a: CardState, b: CardState): CardState {
  // The most recent review carries the scheduler's latest knowledge.
  if ((a.lastReview ?? '') !== (b.lastReview ?? '')) return (a.lastReview ?? '') > (b.lastReview ?? '') ? a : b;
  return a.reps >= b.reps ? a : b;
}

function mergeNode(a: NodeProgress, b: NodeProgress): NodeProgress {
  const last = later(a.lastCompletedAt, b.lastCompletedAt);
  const node: NodeProgress = {
    nodeId: a.nodeId,
    completions: Math.max(a.completions, b.completions),
    complete: a.complete || b.complete,
    bestAccuracy: Math.max(a.bestAccuracy, b.bestAccuracy),
  };
  if (last) node.lastCompletedAt = last;
  return node;
}

function mergeRecord<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T): Record<string, T> {
  const out: Record<string, T> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = k in out ? pick(out[k]!, v) : v;
  return out;
}

function mergeQuests(newer: Quest[], older: Quest[]): Quest[] {
  // Quests are issued per day; only same-day quests can be combined.
  const byId = new Map(older.map((q) => [q.id, q]));
  return newer.map((q) => {
    const o = byId.get(q.id);
    if (!o || o.issuedDate !== q.issuedDate) return q;
    return { ...q, progress: Math.max(q.progress, o.progress), claimed: q.claimed || o.claimed };
  });
}

/**
 * @param local this device's state
 * @param remote the other copy
 * @param localIsNewer whether this device saved more recently
 */
export function mergeUsers(local: UserState, remote: UserState, localIsNewer: boolean): UserState {
  const newer = localIsNewer ? local : remote;
  const older = localIsNewer ? remote : local;

  // Today's XP: same day takes the larger count; otherwise the later day wins.
  const today =
    local.todayDate === remote.todayDate
      ? { todayDate: local.todayDate, todayXp: Math.max(local.todayXp, remote.todayXp) }
      : local.todayDate > remote.todayDate
        ? { todayDate: local.todayDate, todayXp: local.todayXp }
        : { todayDate: remote.todayDate, todayXp: remote.todayXp };

  // Streak: whichever met its goal most recently is current; records combine.
  const s = (local.streak.lastGoalDate ?? '') === (remote.streak.lastGoalDate ?? '')
    ? (local.streak.current >= remote.streak.current ? local.streak : remote.streak)
    : (local.streak.lastGoalDate ?? '') > (remote.streak.lastGoalDate ?? '') ? local.streak : remote.streak;
  const streak = {
    ...s,
    longest: Math.max(local.streak.longest, remote.streak.longest, s.current),
    history: [...new Set([...local.streak.history, ...remote.streak.history])].sort(),
  };

  // League: same week keeps the higher weekly XP; otherwise the later week.
  const league =
    local.league.weekStart === remote.league.weekStart
      ? (local.league.weeklyXp >= remote.league.weeklyXp ? local.league : remote.league)
      : local.league.weekStart > remote.league.weekStart ? local.league : remote.league;

  return {
    ...newer,
    schemaVersion: Math.max(local.schemaVersion, remote.schemaVersion),
    createdAt: local.createdAt <= remote.createdAt ? local.createdAt : remote.createdAt,
    enrolledTrackIds: [...new Set([...newer.enrolledTrackIds, ...older.enrolledTrackIds])],
    totalXp: Math.max(local.totalXp, remote.totalXp),
    ...today,
    streak,
    league,
    cards: mergeRecord(local.cards, remote.cards, mergeCard),
    nodes: mergeRecord(local.nodes, remote.nodes, mergeNode),
    quests: mergeQuests(newer.quests, older.quests),
    achievements: newer.achievements.map((a) => {
      const o = older.achievements.find((x) => x.id === a.id);
      return o && o.value > a.value ? { ...a, value: o.value } : a;
    }),
    kindStats: mergeRecord(local.kindStats as Record<string, { seen: number; correct: number }>, remote.kindStats as Record<string, { seen: number; correct: number }>, (x, y) =>
      x.seen >= y.seen ? x : y,
    ) as UserState['kindStats'],
    lessonsCompleted: Math.max(local.lessonsCompleted, remote.lessonsCompleted),
    perfectLessons: Math.max(local.perfectLessons, remote.perfectLessons),
    bestCombo: Math.max(local.bestCombo, remote.bestCombo),
  };
}
