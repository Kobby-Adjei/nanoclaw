/**
 * Small authoring helpers. Content is data, but writing 150 exercises as raw
 * object literals buries the actual teaching under boilerplate; these keep each
 * exercise readable as a question rather than as a struct.
 */

import type { Lesson, PathNode, Unit, UnitColor, CodeBlock } from '@devlingo/core';
import type { Exercise } from '@devlingo/core';

/** Options lettered a, b, c... so `correctOptionId` reads as the answer key. */
export function opts(...labels: string[]): Array<{ id: string; label: string }> {
  return labels.map((label, i) => ({ id: String.fromCharCode(97 + i), label }));
}

/** Same as `opts`, rendered monospace. */
export function codeOpts(...labels: string[]): Array<{ id: string; label: string; code: boolean }> {
  return labels.map((label, i) => ({ id: String.fromCharCode(97 + i), label, code: true }));
}

export function py(source: string, highlight?: number[]): CodeBlock {
  const block: CodeBlock = { language: 'python', source: dedent(source) };
  if (highlight) block.highlight = highlight;
  return block;
}

export function text(source: string): CodeBlock {
  return { language: 'text', source: dedent(source) };
}

/** Strip common leading indentation so template literals can be indented in source. */
export function dedent(source: string): string {
  const lines = source.replace(/^\n/, '').replace(/\n\s*$/, '').split('\n');
  const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^ */)?.[0].length ?? 0);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(min)).join('\n');
}

export function lesson(id: string, title: string, exercises: Exercise[], intro?: string[]): PathNode {
  const l: Lesson = { id, title, exercises };
  if (intro) l.intro = { points: intro };
  return { kind: 'lesson', id: `node:${id}`, lesson: l };
}

export function chest(id: string, xp = 15): PathNode {
  return { kind: 'chest', id: `node:${id}`, xp };
}

export function practice(id: string, title = 'Practice'): PathNode {
  return { kind: 'practice', id: `node:${id}`, title };
}

export function trophy(id: string, title: string): PathNode {
  return { kind: 'trophy', id: `node:${id}`, title };
}

export function unit(input: {
  id: string;
  index: number;
  title: string;
  description: string;
  color: UnitColor;
  nodes: PathNode[];
}): Unit {
  return input;
}
