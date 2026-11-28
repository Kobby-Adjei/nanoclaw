/**
 * Grading. One pure function per exercise kind, dispatched by `gradeAnswer`.
 *
 * Graders never mutate and never reach for clocks or randomness, so a session
 * can be replayed deterministically from its answer log.
 */

import type { Exercise } from '../types/exercise.js';
import type { Answer, Grade } from '../types/answer.js';

const CORRECT: Grade = { correct: true, credit: 1 };

function wrong(detail?: string): Grade {
  return detail === undefined ? { correct: false, credit: 0 } : { correct: false, credit: 0, detail };
}

/** Compare two string arrays for exact element-wise equality. */
function sameSequence(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

/** Set equality, ignoring order and duplicates. */
function sameSet(a: readonly string[], b: readonly string[]): boolean {
  const left = new Set(a);
  const right = new Set(b);
  if (left.size !== right.size) return false;
  for (const value of left) if (!right.has(value)) return false;
  return true;
}

/**
 * Normalise free-text output for comparison: trim the whole thing, trim each
 * line, and collapse runs of internal whitespace. This forgives indentation and
 * trailing-newline differences without forgiving a genuinely different answer.
 */
export function normalizeOutput(text: string): string {
  return text
    .trim()
    .split('\n')
    .map((line) => line.trim().replace(/\s+/g, ' '))
    .join('\n');
}

/** Count how many positions two equal-length sequences agree on. */
function positionalMatches(a: readonly string[], b: readonly string[]): number {
  let hits = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) if (a[i] === b[i]) hits += 1;
  return hits;
}

export function gradeAnswer(exercise: Exercise, answer: Answer): Grade {
  if (exercise.kind !== answer.kind) {
    throw new Error(
      `Answer kind "${answer.kind}" does not match exercise kind "${exercise.kind}"`,
    );
  }

  switch (exercise.kind) {
    case 'choice': {
      const a = answer as Extract<Answer, { kind: 'choice' }>;
      return a.optionId === exercise.correctOptionId ? CORRECT : wrong();
    }

    case 'multi_choice': {
      const a = answer as Extract<Answer, { kind: 'multi_choice' }>;
      if (sameSet(a.optionIds, exercise.correctOptionIds)) return CORRECT;
      // Report partial credit so the UI can say "2 of 3" without awarding a pass.
      const correctSet = new Set(exercise.correctOptionIds);
      const hits = a.optionIds.filter((id) => correctSet.has(id)).length;
      const misses = a.optionIds.filter((id) => !correctSet.has(id)).length;
      const credit = Math.max(0, (hits - misses) / exercise.correctOptionIds.length);
      return {
        correct: false,
        credit,
        detail: `You found ${hits} of ${exercise.correctOptionIds.length}.`,
      };
    }

    case 'assemble': {
      const a = answer as Extract<Answer, { kind: 'assemble' }>;
      const accepted = [exercise.solution, ...(exercise.alternateSolutions ?? [])];
      if (accepted.some((candidate) => sameSequence(a.tokens, candidate))) return CORRECT;
      const best = Math.max(...accepted.map((c) => positionalMatches(a.tokens, c)));
      return { correct: false, credit: best / exercise.solution.length };
    }

    case 'fill_blank': {
      const a = answer as Extract<Answer, { kind: 'fill_blank' }>;
      if (sameSequence(a.fills, exercise.solution)) return CORRECT;
      const hits = positionalMatches(a.fills, exercise.solution);
      return {
        correct: false,
        credit: hits / exercise.solution.length,
        detail:
          exercise.solution.length > 1
            ? `${hits} of ${exercise.solution.length} blanks were right.`
            : undefined,
      };
    }

    case 'match_pairs': {
      const a = answer as Extract<Answer, { kind: 'match_pairs' }>;
      // The board only finishes once every pair is matched, so it always counts
      // as cleared -- matching that, a mismatched tap shakes but costs no heart.
      // Mismatches still lower credit, which tells the scheduler recall was shaky.
      if (a.wrongTaps === 0) return CORRECT;
      return {
        correct: true,
        credit: Math.max(0, 1 - a.wrongTaps / exercise.pairs.length),
        detail: `${a.wrongTaps} mismatched ${a.wrongTaps === 1 ? 'tap' : 'taps'}.`,
      };
    }

    case 'order_lines': {
      const a = answer as Extract<Answer, { kind: 'order_lines' }>;
      if (sameSequence(a.order, exercise.solution)) return CORRECT;
      return {
        correct: false,
        credit: positionalMatches(a.order, exercise.solution) / exercise.solution.length,
      };
    }

    case 'predict_output': {
      const a = answer as Extract<Answer, { kind: 'predict_output' }>;
      if (exercise.options && exercise.correctOptionId !== undefined) {
        return a.optionId === exercise.correctOptionId ? CORRECT : wrong();
      }
      if (exercise.expectedOutput !== undefined) {
        const got = normalizeOutput(a.text ?? '');
        return got === normalizeOutput(exercise.expectedOutput) ? CORRECT : wrong();
      }
      throw new Error(
        `predict_output exercise "${exercise.id}" has neither options nor expectedOutput`,
      );
    }

    case 'code_write': {
      const a = answer as Extract<Answer, { kind: 'code_write' }>;
      if (a.results.length === 0) return wrong('Your code did not run.');
      const passed = a.results.filter((r) => r.passed).length;
      if (passed === a.results.length) return CORRECT;
      const firstFail = a.results.find((r) => !r.passed);
      const detail = firstFail?.error
        ? firstFail.error
        : firstFail
          ? `${firstFail.expression} gave ${firstFail.actual}, expected ${firstFail.expected}`
          : undefined;
      return { correct: false, credit: passed / a.results.length, detail };
    }

    case 'numeric': {
      const a = answer as Extract<Answer, { kind: 'numeric' }>;
      const tolerance = exercise.tolerance ?? 0;
      return Math.abs(a.value - exercise.answer) <= tolerance ? CORRECT : wrong();
    }

    case 'design_build': {
      const a = answer as Extract<Answer, { kind: 'design_build' }>;
      const traps = a.selectedIds.filter((id) => exercise.trapIds?.includes(id));
      if (traps.length > 0) {
        const labels = traps
          .map((id) => exercise.palette.find((p) => p.id === id)?.label ?? id)
          .join(', ');
        return { correct: false, credit: 0, detail: `${labels} does not belong here.` };
      }
      if (!sameSet(a.selectedIds, exercise.requiredIds)) {
        const required = new Set(exercise.requiredIds);
        const hits = a.selectedIds.filter((id) => required.has(id)).length;
        return {
          correct: false,
          credit: hits / exercise.requiredIds.length,
          detail: `You placed ${hits} of ${exercise.requiredIds.length} needed components.`,
        };
      }
      if (exercise.orderedSolution && !sameSequence(a.order ?? [], exercise.orderedSolution)) {
        return { correct: false, credit: 0.5, detail: 'Right components, wrong order.' };
      }
      return CORRECT;
    }

    case 'rank': {
      const a = answer as Extract<Answer, { kind: 'rank' }>;
      if (sameSequence(a.order, exercise.solution)) return CORRECT;
      return {
        correct: false,
        credit: positionalMatches(a.order, exercise.solution) / exercise.solution.length,
      };
    }

    case 'true_false': {
      const a = answer as Extract<Answer, { kind: 'true_false' }>;
      return a.value === exercise.isTrue ? CORRECT : wrong();
    }

    case 'hotspot': {
      const a = answer as Extract<Answer, { kind: 'hotspot' }>;
      return a.line === exercise.correctLine
        ? CORRECT
        : wrong(`Line ${exercise.correctLine} is the one with the bug.`);
    }

    case 'explain': {
      const a = answer as Extract<Answer, { kind: 'explain' }>;
      const total = exercise.keyPoints.length;
      // Count distinct, in-range indices only, so a malformed answer can't inflate credit.
      const hit = new Set(a.hitPoints.filter((i) => Number.isInteger(i) && i >= 0 && i < total)).size;
      const credit = total === 0 ? 1 : hit / total;
      const pass = exercise.passRatio ?? 0.6;
      return {
        correct: credit >= pass,
        credit,
        detail: `You covered ${hit} of ${total} key points.`,
      };
    }

    default: {
      // Exhaustiveness guard: adding an exercise kind without a grader fails here.
      const never: never = exercise;
      throw new Error(`No grader for exercise ${JSON.stringify(never)}`);
    }
  }
}
