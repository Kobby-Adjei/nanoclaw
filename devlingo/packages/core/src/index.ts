/**
 * @devlingo/core -- platform-agnostic learning engine.
 *
 * Nothing in this package touches the DOM, storage, or a network. That is what
 * lets the same engine drive the web client today and a React Native client
 * later without the rules of the game forking into two implementations.
 */

// Types
export type {
  ConceptId,
  Difficulty,
  Exercise,
  ExerciseKind,
  ExerciseBase,
  Flow,
  CodeBlock,
  RichText,
  ChoiceExercise,
  MultiChoiceExercise,
  AssembleExercise,
  FillBlankExercise,
  MatchPairsExercise,
  OrderLinesExercise,
  PredictOutputExercise,
  CodeWriteExercise,
  NumericExercise,
  DesignBuildExercise,
  RankExercise,
  TrueFalseExercise,
  HotspotExercise,
  ExplainExercise,
} from './types/exercise.js';
export { EXERCISE_KINDS } from './types/exercise.js';

export type { Answer, Grade, CodeTestResult } from './types/answer.js';

export type {
  Concept,
  Lesson,
  PathNode,
  Unit,
  Track,
  UnitColor,
  ContentIndex,
} from './types/content.js';
export { buildContentIndex, unitOfNode } from './types/content.js';

export type {
  UserState,
  CardState,
  NodeProgress,
  StreakState,
  LeagueState,
  LeagueTier,
  HeartsState,
  Quest,
  QuestKind,
  Achievement,
  ExerciseKindStat,
} from './types/user.js';
export { SCHEMA_VERSION } from './types/user.js';

// Spaced repetition
export {
  Rating,
  FSRS5_DEFAULT_WEIGHTS,
  DEFAULT_FSRS_CONFIG,
  retrievability,
  intervalForRetention,
  fuzzInterval,
  createCard,
  reviewCard,
  cardStrength,
  ratingFromOutcome,
} from './srs/fsrs.js';
export type { FsrsConfig, ReviewOutcome } from './srs/fsrs.js';

export {
  dueConcepts,
  dueCount,
  strengthBuckets,
  exercisesByConcept,
  buildPracticeSession,
  ensureCards,
  reviewForecast,
} from './srs/scheduler.js';
export type { DueConcept, PracticeSelection } from './srs/scheduler.js';

// Gamification
export {
  XP_PER_LESSON,
  XP_PERFECT_BONUS,
  XP_PER_PRACTICE,
  COMBO_BONUS_THRESHOLD,
  DAILY_GOALS,
  computeSessionXp,
  dailyGoalProgress,
} from './gamification/xp.js';
export type { XpBreakdown } from './gamification/xp.js';
export {
  RARITIES,
  UPGRADE_CHANCES,
  activeBoost,
  applyChestReward,
  questChestRarity,
  rollChestReward,
  rollUpgrade,
} from './gamification/chests.js';
export type { ChestReward, Rarity, XpBoost } from './gamification/chests.js';

export {
  MAX_HEARTS,
  HEART_REGEN_MS,
  createHearts,
  regenerateHearts,
  loseHeart,
  earnHeart,
  refillHearts,
  msUntilNextHeart,
  canStartLesson,
} from './gamification/hearts.js';

export {
  MAX_FREEZES,
  createStreak,
  effectiveStreak,
  streakAtRisk,
  goalMetToday,
  recordGoalMet,
  grantFreeze,
  recentDays,
  todayKey,
} from './gamification/streak.js';
export type { StreakAdvance } from './gamification/streak.js';

export {
  LEAGUE_TIERS,
  LEAGUE_META,
  COHORT_SIZE,
  PROMOTION_SLOTS,
  DEMOTION_SLOTS,
  createLeague,
  buildCohort,
  standing,
  rolloverWeek,
} from './gamification/leagues.js';
export type { LeagueStanding, WeekRollover } from './gamification/leagues.js';

export {
  QUESTS_PER_DAY,
  generateDailyQuests,
  refreshQuests,
  applyQuestProgress,
  questComplete,
  unclaimedQuests,
  createAchievements,
  refreshAchievements,
  achievementLevel,
  achievementProgress,
} from './gamification/quests.js';
export type { QuestEvent, DerivedMetrics } from './gamification/quests.js';

// Session
export { gradeAnswer, normalizeOutput } from './session/grading.js';
export {
  startSession,
  currentExercise,
  sessionProgress,
  submitAnswer,
  revealHint,
  abandonSession,
  skipExercise,
  summarize,
  expectedMsFor,
} from './session/machine.js';
export type {
  SessionState,
  SessionKind,
  SessionStatus,
  SessionSummary,
  SubmitResult,
  AnsweredRecord,
} from './session/machine.js';

export { commitSession, claimQuest, claimQuestChest, openChest, openChestNode, deriveMetrics } from './session/commit.js';
export type { CommitResult, CommitRewards } from './session/commit.js';

export {
  nodeProgressOf,
  activeNodeId,
  nodeStatus,
  unitStatus,
  trackProgress,
  completeNode,
  nodeSessionLength,
  trackExerciseCount,
} from './session/progress.js';
export type { NodeStatus, UnitStatus, TrackProgress } from './session/progress.js';

// User state
export { createUser, migrateUser, refreshOnLoad } from './user.js';

// Utilities
export { createRng, hashSeed } from './util/random.js';
export { speakable, lineKey } from './util/speech.js';
export type { Rng } from './util/random.js';
export {
  MS_PER_DAY,
  localDateKey,
  parseDateKey,
  daysBetweenKeys,
  addDaysToKey,
  weekStartKey,
  elapsedDays,
  formatCountdown,
} from './util/time.js';
