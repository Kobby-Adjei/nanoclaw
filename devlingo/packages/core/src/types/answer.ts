/** Learner submissions, one shape per exercise kind. */

export type Answer =
  | { kind: 'choice'; optionId: string }
  | { kind: 'multi_choice'; optionIds: string[] }
  | { kind: 'assemble'; tokens: string[] }
  | { kind: 'fill_blank'; fills: string[] }
  /** Match-pairs is graded live; `wrongTaps` is how many mismatched taps happened. */
  | { kind: 'match_pairs'; wrongTaps: number }
  | { kind: 'order_lines'; order: string[] }
  | { kind: 'predict_output'; optionId?: string; text?: string }
  /** Code is executed by the host runtime; results are passed back in. */
  | { kind: 'code_write'; source: string; results: CodeTestResult[] }
  | { kind: 'numeric'; value: number }
  | { kind: 'design_build'; selectedIds: string[]; order?: string[] }
  | { kind: 'rank'; order: string[] }
  | { kind: 'true_false'; value: boolean }
  | { kind: 'hotspot'; line: number }
  /** Indices into keyPoints that the learner says their answer covered. */
  | { kind: 'explain'; response: string; hitPoints: number[] };

export interface CodeTestResult {
  expression: string;
  expected: string;
  actual: string;
  passed: boolean;
  error?: string;
}

export interface Grade {
  correct: boolean;
  /** 0-1 credit, for exercises that can be partially right. */
  credit: number;
  /** Short, specific feedback shown in the result banner. */
  detail?: string;
}
