/**
 * Learner state. Everything here is persisted and everything here is derived
 * from events the learner caused -- no server-side truth, so the shapes need to
 * be forward-compatible (optional fields, explicit schema version).
 */

import type { ConceptId } from './exercise.js';
import type { ExerciseKind } from './exercise.js';

export const SCHEMA_VERSION = 1;

/** FSRS card state for one concept. */
export interface CardState {
  conceptId: ConceptId;
  /** FSRS memory stability, in days. */
  stability: number;
  /** FSRS difficulty, 1-10. */
  difficulty: number;
  /** ISO timestamp of the last review, or null for a card never seen. */
  lastReview: string | null;
  /** ISO timestamp when this card becomes due. */
  due: string;
  /** Lifecycle phase, which decides whether short-term scheduling applies. */
  phase: 'new' | 'learning' | 'review' | 'relearning';
  /** Total times reviewed. */
  reps: number;
  /** Times rated Again after having been in review. */
  lapses: number;
}

/** Per-node progress on the path. */
export interface NodeProgress {
  nodeId: string;
  /** Times this node has been completed. 0 means started but unfinished. */
  completions: number;
  /** True once it has been completed at least once. */
  complete: boolean;
  /** Best accuracy achieved, 0-1. */
  bestAccuracy: number;
  lastCompletedAt?: string;
}

export interface StreakState {
  /** Consecutive days with at least one finished lesson or practice. */
  current: number;
  longest: number;
  /** YYYY-MM-DD of the last active day, in the learner's local time. */
  lastGoalDate: string | null;
  /** Unused streak freezes held. A freeze covers one missed day automatically. */
  freezes: number;
  /** YYYY-MM-DD active days, kept for the calendar view. */
  history: string[];
}

export type LeagueTier =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'sapphire'
  | 'ruby'
  | 'emerald'
  | 'diamond';

export interface LeagueState {
  tier: LeagueTier;
  /** XP earned inside the current weekly cycle. */
  weeklyXp: number;
  /** ISO date (YYYY-MM-DD) the current week started, always a Monday. */
  weekStart: string;
  /** Simulated cohort, since there is no server. Regenerated each week. */
  cohort: Array<{ name: string; xp: number; avatar: string; isUser?: boolean }>;
}

export interface HeartsState {
  /** Current hearts, 0..max. */
  count: number;
  max: number;
  /** ISO timestamp the next heart regenerates, or null when full. */
  nextRegenAt: string | null;
  /** Unlimited hearts (the "super" equivalent). Disables the fail state. */
  unlimited: boolean;
}

export type QuestKind =
  | 'earn_xp'
  | 'complete_lessons'
  | 'perfect_lessons'
  | 'review_cards'
  | 'no_mistakes_streak';

export interface Quest {
  id: string;
  kind: QuestKind;
  description: string;
  target: number;
  progress: number;
  xpReward: number;
  /** YYYY-MM-DD the quest was issued. Quests reset daily. */
  issuedDate: string;
  claimed: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  /** Tier thresholds; the achievement levels up as the metric grows. */
  tiers: number[];
  /** Current metric value. */
  value: number;
  icon: string;
}

export interface ExerciseKindStat {
  seen: number;
  correct: number;
}

export interface UserState {
  schemaVersion: number;
  createdAt: string;
  /** Display name, used in the league table. */
  name: string;
  avatar: string;
  /** Track the learner is currently on. */
  activeTrackId: string;
  /** Tracks the learner has enrolled in. */
  enrolledTrackIds: string[];
  totalXp: number;
  /** Daily XP goal. Duolingo's options are 10/20/30/50; mirrored here. */
  dailyGoal: number;
  /** XP earned today, reset at local midnight. */
  todayXp: number;
  /** YYYY-MM-DD that `todayXp` refers to. */
  todayDate: string;
  hearts: HeartsState;
  streak: StreakState;
  league: LeagueState;
  /** Keyed by conceptId. */
  cards: Record<ConceptId, CardState>;
  /** Keyed by nodeId. */
  nodes: Record<string, NodeProgress>;
  quests: Quest[];
  achievements: Achievement[];
  /** Accuracy per exercise kind, for the stats screen. */
  kindStats: Partial<Record<ExerciseKind, ExerciseKindStat>>;
  /** Total lessons completed, all tracks. */
  lessonsCompleted: number;
  /** Lessons cleared with zero mistakes. Feeds the Sharpshooter achievement. */
  perfectLessons: number;
  /** Best correct-answer run ever achieved in a single session. */
  bestCombo: number;
  settings: {
    sound: boolean;
    /** Byte reads his lines aloud. Missing on older saves, which means on. */
    voice?: boolean;
    haptics: boolean;
    reducedMotion: boolean;
  };
  /** An XP multiplier won from a chest, until it runs out. */
  boost?: { multiplier: number; until: string } | null;
}
