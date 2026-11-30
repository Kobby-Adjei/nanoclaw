import { useEffect, useMemo } from 'react';
import { createRng, hashSeed, type Answer, type Exercise } from '@devlingo/core';

export interface ExerciseProps<K extends Exercise['kind'] = Exercise['kind']> {
  exercise: Extract<Exercise, { kind: K }>;
  /** Set the draft answer; null keeps CHECK disabled. */
  onAnswer(answer: Answer | null): void;
  /** For exercises that finish themselves, like match pairs. */
  onSubmit(answer: Answer): void;
  /** True once graded: inputs freeze and the answer is revealed. */
  checked: boolean;
  /** Seed for shuffles; changes between attempts so a requeued exercise reshuffles. */
  seed: number;
  /** Point at the right answer: a new concept's guided first try. */
  guide?: boolean;
  /** Options already tried and missed on this question: crossed out and off. */
  ruledOut?: string[];
}

/** A shuffle that is stable for one attempt but differs between attempts. */
export function useShuffled<T>(items: readonly T[], seed: number, salt: string): T[] {
  return useMemo(() => createRng(hashSeed(salt) ^ seed).shuffle(items), [items, seed, salt]);
}

/** Shuffle, guaranteeing the result differs from the input order when possible. */
export function useShuffledDifferent<T>(items: readonly T[], seed: number, salt: string): T[] {
  return useMemo(() => {
    if (items.length < 2) return [...items];
    const rng = createRng(hashSeed(salt) ^ seed);
    for (let i = 0; i < 8; i += 1) {
      const out = rng.shuffle(items);
      if (out.some((v, j) => v !== items[j])) return out;
    }
    return [...items].reverse();
  }, [items, seed, salt]);
}

/** Number keys 1-9 trigger options; a common desktop shortcut in lesson apps. */
export function useNumberKeys(count: number, onKey: (index: number) => void, active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number.parseInt(e.key, 10);
      if (n >= 1 && n <= count) {
        e.preventDefault();
        onKey(n - 1);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [count, onKey, active]);
}

/**
 * The text shown as "Correct answer:" in the result banner. Every kind gets a
 * readable rendering, because "you got it wrong" without the right answer
 * teaches nothing.
 */
export function correctAnswerText(e: Exercise): string | null {
  switch (e.kind) {
    case 'choice':
      return e.options.find((o) => o.id === e.correctOptionId)?.label ?? null;
    case 'multi_choice':
      return e.options.filter((o) => e.correctOptionIds.includes(o.id)).map((o) => o.label).join('\n');
    case 'assemble':
      return e.solution.join(' ');
    case 'fill_blank':
      return e.solution.join(', ');
    case 'match_pairs':
      return null;
    case 'order_lines':
      return e.solution.join('\n');
    case 'rank':
      return e.solution.map((s, i) => `${i + 1}. ${s}`).join('\n');
    case 'predict_output':
      return e.expectedOutput ?? e.options?.find((o) => o.id === e.correctOptionId)?.label ?? null;
    case 'code_write':
      return e.solution.trimEnd();
    case 'numeric':
      return `${e.answer}${e.unit ? ` ${e.unit}` : ''}`;
    case 'design_build': {
      const ids = e.orderedSolution ?? e.requiredIds;
      const sep = e.orderedSolution ? ' → ' : ', ';
      return ids.map((id) => e.palette.find((p) => p.id === id)?.label ?? id).join(sep);
    }
    case 'true_false':
      return e.isTrue ? 'True' : 'False';
    case 'hotspot':
      return `Line ${e.correctLine}: ${e.code.source.split('\n')[e.correctLine - 1]?.trim() ?? ''}`;
    case 'explain':
      // The model answer is already on screen after the reveal.
      return null;
  }
}

/** Whether an exercise's answer key reads best in monospace. */
export function answerIsCode(e: Exercise): boolean {
  return (
    e.kind === 'code_write' ||
    e.kind === 'hotspot' ||
    e.kind === 'predict_output' ||
    (e.kind === 'assemble' && Boolean(e.mono)) ||
    (e.kind === 'order_lines' && Boolean(e.mono)) ||
    e.kind === 'fill_blank' ||
    (e.kind === 'choice' && e.options.some((o) => 'code' in o && o.code))
  );
}
