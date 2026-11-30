/**
 * Exercise type definitions.
 *
 * Every exercise is a discriminated union member keyed on `kind`. The UI has one
 * renderer per `kind`; the grading engine has one grader per `kind`. Adding a new
 * exercise type means adding a member here, a grader in `grading.ts`, and a
 * renderer in the client -- the type checker will tell you if you forget either.
 */

/** A concept is an atomic, reviewable skill. SRS cards are keyed on concept ids. */
export type ConceptId = string;

/** How hard an exercise is, used to weight XP and to order within a lesson. */
export type Difficulty = 'intro' | 'easy' | 'medium' | 'hard';

/**
 * An animated sequence diagram: actors across the top, messages travelling
 * between them one step at a time. Used to show how a system really behaves
 * (a sign-in, a race for the last seat, a voice round trip).
 */
export interface Flow {
  /** 2-4 participants, left to right. */
  actors: Array<{ id: string; label: string; icon: string }>;
  /** Played in order; a step with `together` starts with the one before it. */
  steps: Array<{
    from: string;
    /** Same as `from` for something an actor does on its own ("locks the row"). */
    to: string;
    label: string;
    tone?: 'ok' | 'bad';
    together?: boolean;
  }>;
  /**
   * "before": shown above the question to set the scene (must not give the
   * answer away). "after": shown with the explanation, once answered.
   */
  show: 'before' | 'after';
  /** Optional caption under the diagram. */
  caption?: string;
}

export interface ExerciseBase {
  id: string;
  /** Concepts this exercise trains. Drives spaced repetition scheduling. */
  conceptIds: ConceptId[];
  difficulty: Difficulty;
  /** Shown after a wrong answer. This is where the real teaching happens. */
  explanation: string;
  /**
   * The coach's nudge: shown after a first wrong answer, when the learner gets
   * to try again on the spot, and on request. Points toward the idea without
   * giving the answer away.
   */
  hint?: string;
  /**
   * Marks a "new concept" question. The coach says this line (key words in
   * **double asterisks**), and on a lesson's first play the right answer is
   * pointed out, so the first time is a guided success. The questions after it
   * practise the same idea without help. Choice, multi-choice and true/false only.
   */
  teach?: string;
  /**
   * How Byte says the teach line out loud, when the written line holds code
   * or symbols that read badly ("s[-1]" is said "s, bracket, minus one").
   * Plain words only.
   */
  say?: string;
  /** Optional animated diagram of the system the question is about. */
  flow?: Flow;
}

/** Inline code or prose segment, so prompts can mix text and monospace. */
export interface RichText {
  text: string;
  code?: boolean;
}

/** Fenced code block attached to a prompt. */
export interface CodeBlock {
  language: 'python' | 'text' | 'json' | 'sql' | 'yaml' | 'bash';
  source: string;
  /** 1-indexed lines to visually highlight. */
  highlight?: number[];
}

// ---------------------------------------------------------------------------
// 1. Single-answer multiple choice: "tap the correct answer"
// ---------------------------------------------------------------------------
export interface ChoiceExercise extends ExerciseBase {
  kind: 'choice';
  prompt: string;
  code?: CodeBlock;
  options: Array<{ id: string; label: string; code?: boolean }>;
  correctOptionId: string;
}

// ---------------------------------------------------------------------------
// 2. Multi-select: "select all that apply"
// ---------------------------------------------------------------------------
export interface MultiChoiceExercise extends ExerciseBase {
  kind: 'multi_choice';
  prompt: string;
  code?: CodeBlock;
  options: Array<{ id: string; label: string; code?: boolean }>;
  correctOptionIds: string[];
}

// ---------------------------------------------------------------------------
// 3. Assemble: build the answer by tapping token tiles in order.
//    This is Duolingo's signature "tap the words" exercise.
// ---------------------------------------------------------------------------
export interface AssembleExercise extends ExerciseBase {
  kind: 'assemble';
  prompt: string;
  code?: CodeBlock;
  /** Tiles shown in the bank, including distractors. Order is shuffled at runtime. */
  tokens: string[];
  /** The correct sequence of tiles. */
  solution: string[];
  /** Other accepted orderings (e.g. commutative argument order). */
  alternateSolutions?: string[][];
  /** Render tiles in monospace. */
  mono?: boolean;
}

// ---------------------------------------------------------------------------
// 4. Fill in the blanks inside a code block from a shared token bank.
// ---------------------------------------------------------------------------
export interface FillBlankExercise extends ExerciseBase {
  kind: 'fill_blank';
  prompt: string;
  /** Source with `___` placeholders, one per blank, in reading order. */
  template: CodeBlock;
  /** Tiles offered for all blanks combined, including distractors. */
  bank: string[];
  /** Correct fill for each blank, in reading order. */
  solution: string[];
}

// ---------------------------------------------------------------------------
// 5. Match pairs: tap a term then its definition, until the board clears.
// ---------------------------------------------------------------------------
export interface MatchPairsExercise extends ExerciseBase {
  kind: 'match_pairs';
  prompt: string;
  pairs: Array<{ id: string; left: string; right: string }>;
  mono?: boolean;
}

// ---------------------------------------------------------------------------
// 6. Order lines: drag code lines or pipeline steps into the right sequence.
// ---------------------------------------------------------------------------
export interface OrderLinesExercise extends ExerciseBase {
  kind: 'order_lines';
  prompt: string;
  /** Lines in correct order; shuffled for display. */
  solution: string[];
  mono?: boolean;
}

// ---------------------------------------------------------------------------
// 7. Predict output: read code, choose or type what it prints.
// ---------------------------------------------------------------------------
export interface PredictOutputExercise extends ExerciseBase {
  kind: 'predict_output';
  prompt: string;
  code: CodeBlock;
  /** When omitted the learner types a free-text answer matched after normalisation. */
  options?: Array<{ id: string; label: string }>;
  correctOptionId?: string;
  expectedOutput?: string;
}

// ---------------------------------------------------------------------------
// 8. Write real code, executed in-browser and checked against test cases.
// ---------------------------------------------------------------------------
export interface CodeWriteExercise extends ExerciseBase {
  kind: 'code_write';
  prompt: string;
  language: 'python';
  /** Pre-filled editor contents. */
  starter: string;
  /** Name the learner's solution must define. */
  entryPoint: string;
  tests: Array<{
    /** Python expression evaluated after the learner's code runs. */
    expression: string;
    /** `repr()` of the expected value. */
    expected: string;
    /** Hidden tests are graded but not shown before submission. */
    hidden?: boolean;
  }>;
  /** Shown as an always-visible reference example. */
  examples?: Array<{ call: string; returns: string }>;
  /**
   * Reference solution. Shown after a wrong attempt, and executed by the
   * content test suite to prove every test case is actually passable.
   */
  solution: string;
}

// ---------------------------------------------------------------------------
// 9. Numeric answer with tolerance. For ML math drills.
// ---------------------------------------------------------------------------
export interface NumericExercise extends ExerciseBase {
  kind: 'numeric';
  prompt: string;
  code?: CodeBlock;
  answer: number;
  /** Absolute tolerance. Defaults to 0 (exact match). */
  tolerance?: number;
  unit?: string;
}

// ---------------------------------------------------------------------------
// 10. System design: pick the components that satisfy a requirement, and
//     optionally wire them in order from client to storage.
// ---------------------------------------------------------------------------
export interface DesignBuildExercise extends ExerciseBase {
  kind: 'design_build';
  prompt: string;
  /** Palette of draggable architecture components. */
  palette: Array<{ id: string; label: string; icon: string }>;
  /** Components that must appear in the solution. */
  requiredIds: string[];
  /** Components that are actively wrong here; selecting one is a mistake. */
  trapIds?: string[];
  /** When set, the selected components must also be ordered this way. */
  orderedSolution?: string[];
}

// ---------------------------------------------------------------------------
// 11. Rank items along an axis: latency, cost, complexity, strength.
// ---------------------------------------------------------------------------
export interface RankExercise extends ExerciseBase {
  kind: 'rank';
  prompt: string;
  /** Label for the top and bottom of the ranking axis. */
  axis: { low: string; high: string };
  /** Items in correct order, low to high; shuffled for display. */
  solution: string[];
}

// ---------------------------------------------------------------------------
// 12. True/false claim. Fast, high-volume concept checking.
// ---------------------------------------------------------------------------
export interface TrueFalseExercise extends ExerciseBase {
  kind: 'true_false';
  claim: string;
  code?: CodeBlock;
  isTrue: boolean;
}

// ---------------------------------------------------------------------------
// 13. Hotspot: tap the line that contains the bug.
// ---------------------------------------------------------------------------
export interface HotspotExercise extends ExerciseBase {
  kind: 'hotspot';
  prompt: string;
  code: CodeBlock;
  /** 1-indexed line number that is the defect. */
  correctLine: number;
}

// ---------------------------------------------------------------------------
// 14. Explain it like the interview: an open question answered out loud or in
//     text, then self-graded against the key points a strong answer covers.
//
//     Machines cannot fairly grade a spoken explanation of someone's own
//     system, so the learner checks off what they actually said. The honesty
//     is the point -- the credit feeds spaced repetition, so a shaky answer
//     comes back sooner, which is exactly what interview prep needs.
// ---------------------------------------------------------------------------
export interface ExplainExercise extends ExerciseBase {
  kind: 'explain';
  /** Who is asking, shown as the speaker. Defaults to "Interviewer". */
  asker?: string;
  /** Optional scene-setting before the question. */
  context?: string;
  prompt: string;
  code?: CodeBlock;
  /** What a strong answer covers. The learner ticks the ones they hit. */
  keyPoints: string[];
  /** A model answer, shown after the attempt. */
  modelAnswer: string;
  /** Fraction of key points needed to count as correct. Defaults to 0.6. */
  passRatio?: number;
  /** The question an interviewer would probably ask next. */
  followUp?: string;
}

export type Exercise =
  | ChoiceExercise
  | MultiChoiceExercise
  | AssembleExercise
  | FillBlankExercise
  | MatchPairsExercise
  | OrderLinesExercise
  | PredictOutputExercise
  | CodeWriteExercise
  | NumericExercise
  | DesignBuildExercise
  | RankExercise
  | TrueFalseExercise
  | HotspotExercise
  | ExplainExercise;

export type ExerciseKind = Exercise['kind'];

/** Every exercise kind, used for exhaustiveness checks and content linting. */
export const EXERCISE_KINDS = [
  'choice',
  'multi_choice',
  'assemble',
  'fill_blank',
  'match_pairs',
  'order_lines',
  'predict_output',
  'code_write',
  'numeric',
  'design_build',
  'rank',
  'true_false',
  'hotspot',
  'explain',
] as const satisfies readonly ExerciseKind[];
