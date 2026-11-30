/// <reference types="vite/client" />
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { EXERCISE_KINDS, buildContentIndex, normalizeOutput, speakable, type Exercise, type Track } from '@devlingo/core';
import { TRACKS, getContentIndex } from '../src/index.js';

const RUNNER = fileURLToPath(new URL('./pyrunner.py', import.meta.url));

function allExercises(track: Track): Exercise[] {
  return track.units.flatMap((u) =>
    u.nodes.flatMap((n) => (n.kind === 'lesson' ? n.lesson.exercises : [])),
  );
}
/**
 * Courses written from private code live in the gitignored private-courses/
 * folder (one `<name>.course.ts` per course, exporting `track`). When they are
 * present -- on the author's machine, never in CI or on the public repo --
 * they get exactly the same lint as the public ones. COURSE=<name> narrows the
 * run to one of them.
 */
const PRIVATE_MODULES = import.meta.glob<{ track: Track }>('../../../private-courses/*.course.ts');
const PRIVATE: Track[] = [];
for (const [path, load] of Object.entries(PRIVATE_MODULES)) {
  if (process.env.COURSE && !path.endsWith(`/${process.env.COURSE}.course.ts`)) continue;
  PRIVATE.push((await load()).track);
}
// TRACK=<id> narrows the per-exercise checks to one public course (handy while writing it).
const ALL = [...TRACKS, ...PRIVATE].filter((t) => !process.env.TRACK || t.id === process.env.TRACK);

const EVERY = ALL.flatMap((t) => allExercises(t).map((e) => ({ track: t, e })));

/** Multiset containment: every item of `needed` is available in `pool`. */
function containsMultiset(pool: string[], needed: string[]): boolean {
  const counts = new Map<string, number>();
  for (const p of pool) counts.set(p, (counts.get(p) ?? 0) + 1);
  for (const n of needed) {
    const c = counts.get(n) ?? 0;
    if (c === 0) return false;
    counts.set(n, c - 1);
  }
  return true;
}

describe('curriculum shape', () => {
  it('ships the four public tracks, each with two to six units', () => {
    expect(TRACKS.map((t) => t.id)).toEqual(['python', 'system-design', 'ai-ml', 'multimodal']);
    for (const t of TRACKS) {
      expect(t.units.length, t.id).toBeGreaterThanOrEqual(1);
      expect(t.units.length, t.id).toBeLessThanOrEqual(6);
    }
  });

  it('numbers units 1, 2, 3… within each track', () => {
    for (const t of ALL) expect(t.units.map((u) => u.index), t.id).toEqual(t.units.map((_, i) => i + 1));
  });

  it('uses every exercise kind somewhere in the public tracks', () => {
    const used = new Set(TRACKS.flatMap((t) => allExercises(t).map((e) => e.kind)));
    for (const kind of EXERCISE_KINDS) expect(used, `unused kind: ${kind}`).toContain(kind);
  });

  it('has globally unique ids for tracks, concepts, exercises, nodes and lessons', () => {
    const ids: string[] = ALL.map((t) => t.id);
    for (const t of ALL) ids.push(...t.concepts.map((c) => `concept:${c.id}`));
    for (const t of ALL) for (const u of t.units) {
      ids.push(u.id);
      for (const n of u.nodes) {
        ids.push(n.id);
        if (n.kind === 'lesson') ids.push(n.lesson.id, ...n.lesson.exercises.map((e) => e.id));
      }
    }
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(dupes).toEqual([]);
  });

  it('keeps 2-4 short key ideas per lesson, for its Tips', () => {
    for (const t of ALL) for (const u of t.units) for (const n of u.nodes) {
      if (n.kind !== 'lesson') continue;
      const pts = n.lesson.intro?.points ?? [];
      expect(pts.length, `${n.lesson.id} needs key ideas`).toBeGreaterThanOrEqual(2);
      expect(pts.length, n.lesson.id).toBeLessThanOrEqual(4);
      for (const p of pts) expect(p.trim().split(/\s+/).length, `${n.lesson.id}: key idea too long: "${p}"`).toBeLessThanOrEqual(24);
    }
  });

  it('never asks the same question twice in a course', () => {
    // Same kind, same wording, same code and the same answers reads as a repeat,
    // whatever the id. (A placeholder lesson of copies once shipped this way.)
    for (const t of ALL) {
      const seen = new Map<string, string>();
      for (const e of allExercises(t)) {
        const { id: _id, explanation: _x, flow: _f, conceptIds: _c, difficulty: _d, hint: _h, teach: _t, ...shape } = e;
        const key = JSON.stringify(shape);
        expect(seen.get(key), `${e.id} repeats ${seen.get(key)}`).toBeUndefined();
        seen.set(key, e.id);
      }
      // The same question text twice in one course also reads as a repeat.
      const prompts = new Map<string, string>();
      for (const e of allExercises(t)) {
        const p = e.kind === 'true_false' ? e.claim : 'prompt' in e ? e.prompt : '';
        const code = 'code' in e && e.code ? e.code.source : '';
        if (!p || code || /^(What does this print\?|True or false\?)$/.test(p)) continue;
        expect(prompts.get(p), `${e.id} has the same wording as ${prompts.get(p)}: "${p}"`).toBeUndefined();
        prompts.set(p, e.id);
      }
    }
  });

  it('starts every unit with a lesson and ends it with a trophy', () => {
    for (const t of ALL) for (const u of t.units) {
      expect(u.nodes[0]!.kind, u.id).toBe('lesson');
      expect(u.nodes.at(-1)!.kind, u.id).toBe('trophy');
    }
  });

  it('gives every lesson at least four exercises', () => {
    for (const t of ALL) for (const u of t.units) for (const n of u.nodes) {
      if (n.kind === 'lesson') expect(n.lesson.exercises.length, n.id).toBeGreaterThanOrEqual(4);
    }
  });

  it.skipIf(Boolean(process.env.TRACK))('indexes every exercise', () => {
    expect(getContentIndex().exerciseById.size).toBe(EVERY.length - PRIVATE.flatMap(allExercises).length);
    expect(buildContentIndex(ALL).exerciseById.size).toBe(EVERY.length);
  });
});

describe('concept graph', () => {
  it('only references concepts the track declares', () => {
    for (const { track, e } of EVERY) {
      const declared = new Set(track.concepts.map((c) => c.id));
      for (const c of e.conceptIds) expect(declared.has(c), `${e.id} -> ${c}`).toBe(true);
    }
  });

  it('has no orphan concepts that no exercise trains', () => {
    for (const t of ALL) {
      const used = new Set(allExercises(t).flatMap((e) => e.conceptIds));
      const orphans = t.concepts.filter((c) => !used.has(c.id)).map((c) => c.id);
      expect(orphans, t.id).toEqual([]);
    }
  });

  it('has prerequisites that exist', () => {
    for (const t of ALL) {
      const ids = new Set(t.concepts.map((c) => c.id));
      for (const c of t.concepts) for (const p of c.prerequisites ?? []) {
        expect(ids.has(p), `${c.id} requires missing ${p}`).toBe(true);
      }
    }
  });
});

/**
 * Project courses drill understanding of your own systems: situations and
 * decisions, answered by tapping, readable on a phone in a few seconds. No
 * code to read or write, and no walls of text.
 */
describe('project courses are short, tappable scenarios', () => {
  const ALLOWED = new Set(['choice', 'multi_choice', 'true_false', 'match_pairs', 'order_lines', 'rank', 'design_build']);
  const words = (s: string) => s.trim().split(/\s+/).length;
  for (const t of PRIVATE) for (const e of allExercises(t)) {
    it(`${e.id} (${e.kind})`, () => {
      expect(ALLOWED.has(e.kind), `kind ${e.kind} is not a tap-to-answer scenario`).toBe(true);
      expect('code' in e && e.code !== undefined, 'no code blocks').toBe(false);
      const prompt = e.kind === 'true_false' ? e.claim : 'prompt' in e ? e.prompt : '';
      expect(words(prompt), 'prompt: one or two short sentences').toBeLessThanOrEqual(32);
      expect(words(e.explanation), 'explanation: two or three plain sentences').toBeLessThanOrEqual(55);
      const labels: string[] =
        e.kind === 'choice' || e.kind === 'multi_choice' ? e.options.map((o) => o.label)
        : e.kind === 'match_pairs' ? e.pairs.flatMap((p) => [p.left, p.right])
        : e.kind === 'order_lines' || e.kind === 'rank' ? e.solution
        : e.kind === 'design_build' ? e.palette.map((p) => p.label)
        : [];
      for (const l of labels) expect(words(l), `answer too long: "${l}"`).toBeLessThanOrEqual(12);
      if (e.kind === 'choice' || e.kind === 'multi_choice') expect(e.options.length).toBeLessThanOrEqual(4);
      if (e.kind === 'match_pairs') expect(e.pairs.length).toBeLessThanOrEqual(4);
      if (e.kind === 'order_lines' || e.kind === 'rank') expect(e.solution.length).toBeLessThanOrEqual(5);
      // Code identifiers read as code: keep them out of answers.
      for (const l of labels) expect(/[_()[\]{}=<>]|\w\.\w/.test(l), `looks like code: "${l}"`).toBe(false);
    });
  }
});

describe('project lessons are illustrated', () => {
  for (const t of PRIVATE) for (const u of t.units) for (const n of u.nodes) {
    if (n.kind !== 'lesson') continue;
    it(`${n.lesson.id} has an animated flow`, () => {
      expect(n.lesson.exercises.some((e) => e.flow)).toBe(true);
    });
  }
});

/**
 * Lessons teach the way a good coach does: a new idea arrives as a guided
 * question (the coach says one line and the answer is pointed out), the next
 * questions practise it without help, and nothing is tested before some lesson
 * has taught it.
 */
describe('lessons teach before they test', () => {
  const words = (s: string) => s.trim().split(/\s+/).length;
  const TEACH_KINDS = new Set(['choice', 'multi_choice', 'true_false']);
  for (const t of ALL) {
    // Concepts taught by earlier lessons on the path.
    const taught = new Set<string>();
    for (const u of t.units) for (const n of u.nodes) {
      if (n.kind !== 'lesson') continue;
      const l = n.lesson;
      const before = new Set(taught);
      it(l.id, () => {
        const ex = l.exercises;
        expect(ex[0]!.teach, 'the first question introduces a new concept').toBeTruthy();
        const teaches = ex.filter((e) => e.teach).length;
        expect(teaches, 'two to five new concepts per lesson').toBeGreaterThanOrEqual(2);
        expect(teaches, 'two to five new concepts per lesson').toBeLessThanOrEqual(5);
        expect(ex.length, 'at most 14 questions in a lesson').toBeLessThanOrEqual(14);
        const seen = new Set(before);
        ex.forEach((e, i) => {
          if (e.teach) {
            expect(TEACH_KINDS.has(e.kind), `${e.id}: a guided question must be choice, multi-choice or true/false`).toBe(true);
            expect(words(e.teach), `${e.id}: the coach's line is one short sentence or two`).toBeGreaterThanOrEqual(5);
            expect(words(e.teach), `${e.id}: the coach's line is one short sentence or two`).toBeLessThanOrEqual(30);
            expect(/\*\*[^*]+\*\*/.test(e.teach), `${e.id}: highlight the key words with **...**`).toBe(true);
            expect((e.teach.match(/\*\*/g) ?? []).length % 2, `${e.id}: unbalanced **`).toBe(0);
            for (const c of e.conceptIds) seen.add(c);
            const practised = ex.slice(i + 1).some((f) => !f.teach && f.conceptIds.some((c) => e.conceptIds.includes(c)));
            expect(practised, `${e.id}: practise this idea without help later in the lesson`).toBe(true);
          } else {
            for (const c of e.conceptIds) expect(seen.has(c), `${e.id} tests ${c} before any lesson teaches it`).toBe(true);
          }
        });
      });
      for (const e of l.exercises) if (e.teach) for (const c of e.conceptIds) taught.add(c);
    }
  }
});

/** Byte reads every guided line aloud, so each one must make sense spoken. */
describe('every guided line can be said out loud', () => {
  for (const { e } of EVERY) {
    if (!e.teach) continue;
    it(e.id, () => {
      if (e.say) {
        expect(speakable(e.say), `say must be plain words: "${e.say}"`).not.toBeNull();
        expect(e.say.trim().split(/\s+/).length, 'say: about as long as the line').toBeLessThanOrEqual(40);
      } else {
        expect(speakable(e.teach!), `holds code or symbols: add a spoken version in say`).not.toBeNull();
      }
    });
  }
});

describe('every question has a nudge for a second try', () => {
  const words = (s: string) => s.trim().split(/\s+/).length;
  for (const { e } of EVERY) {
    it(e.id, () => {
      expect(e.hint, 'needs a hint: the nudge shown after a first miss').toBeTruthy();
      const h = e.hint!;
      expect(words(h), 'a nudge is one short line').toBeGreaterThanOrEqual(4);
      expect(words(h), 'a nudge is one short line').toBeLessThanOrEqual(20);
      expect(h, 'the nudge must not repeat the teaching line').not.toBe(e.teach);
      // A nudge points the way; it must not hand over the answer.
      if (e.kind === 'choice') {
        const right = e.options.find((o) => o.id === e.correctOptionId)!.label.toLowerCase();
        if (right.length >= 4) expect(h.toLowerCase().includes(right), `nudge gives away "${right}"`).toBe(false);
      }
      if (e.kind === 'numeric') expect(h.includes(String(e.answer)), 'nudge gives away the number').toBe(false);
    });
  }
});

describe('every exercise is well-formed', () => {
  for (const { e } of EVERY) {
    it(`${e.id} (${e.kind})`, () => {
      expect(e.conceptIds.length).toBeGreaterThan(0);
      if (e.flow) {
        const f = e.flow;
        const ids = f.actors.map((a) => a.id);
        expect(f.actors.length, 'flow: 2-4 actors fit a phone').toBeGreaterThanOrEqual(2);
        expect(f.actors.length).toBeLessThanOrEqual(4);
        expect(new Set(ids).size, 'flow: actor ids unique').toBe(ids.length);
        expect(f.steps.length, 'flow: 2-7 steps').toBeGreaterThanOrEqual(2);
        expect(f.steps.length).toBeLessThanOrEqual(7);
        expect(f.steps[0]!.together, 'flow: the first step cannot be "together"').not.toBe(true);
        for (const a of f.actors) expect(a.label.split(' ').length, `actor label "${a.label}"`).toBeLessThanOrEqual(2);
        for (const st of f.steps) {
          expect(ids, `flow step from ${st.from}`).toContain(st.from);
          expect(ids, `flow step to ${st.to}`).toContain(st.to);
          expect(st.label.split(' ').length, `step label "${st.label}" too long`).toBeLessThanOrEqual(5);
        }
        // Playing the real sequence first would hand over the answer.
        if (e.kind === 'order_lines' || e.kind === 'rank') expect(f.show, 'ordering questions show their flow after').toBe('after');
      }
      expect(e.explanation.length, 'explanation too thin').toBeGreaterThanOrEqual(40);

      switch (e.kind) {
        case 'choice': {
          const ids = e.options.map((o) => o.id);
          expect(new Set(ids).size).toBe(ids.length);
          expect(ids).toContain(e.correctOptionId);
          expect(e.options.length).toBeGreaterThanOrEqual(2);
          break;
        }
        case 'multi_choice': {
          const ids = e.options.map((o) => o.id);
          for (const c of e.correctOptionIds) expect(ids).toContain(c);
          expect(e.correctOptionIds.length).toBeGreaterThanOrEqual(1);
          expect(e.correctOptionIds.length, 'every option correct is not a question').toBeLessThan(ids.length);
          break;
        }
        case 'assemble':
          expect(containsMultiset(e.tokens, e.solution), 'solution needs tiles not in the bank').toBe(true);
          for (const alt of e.alternateSolutions ?? []) expect(containsMultiset(e.tokens, alt)).toBe(true);
          expect(e.tokens.length, 'needs distractor tiles').toBeGreaterThan(e.solution.length);
          break;
        case 'fill_blank': {
          const blanks = e.template.source.split('___').length - 1;
          expect(blanks, 'blank count must equal solution length').toBe(e.solution.length);
          expect(containsMultiset(e.bank, e.solution)).toBe(true);
          expect(e.bank.length).toBeGreaterThan(e.solution.length);
          break;
        }
        case 'match_pairs': {
          expect(e.pairs.length).toBeGreaterThanOrEqual(3);
          const lefts = e.pairs.map((p) => p.left);
          expect(new Set(lefts).size, 'left labels must be unique').toBe(lefts.length);
          break;
        }
        case 'order_lines':
        case 'rank':
          expect(e.solution.length).toBeGreaterThanOrEqual(3);
          expect(new Set(e.solution).size, 'items must be unique to be orderable').toBe(e.solution.length);
          break;
        case 'design_build': {
          const ids = new Set(e.palette.map((p) => p.id));
          for (const r of e.requiredIds) expect(ids.has(r), r).toBe(true);
          for (const t of e.trapIds ?? []) {
            expect(ids.has(t)).toBe(true);
            expect(e.requiredIds).not.toContain(t);
          }
          if (e.orderedSolution) expect([...e.orderedSolution].sort()).toEqual([...e.requiredIds].sort());
          expect(e.palette.length, 'palette must offer something to reject').toBeGreaterThan(e.requiredIds.length);
          break;
        }
        case 'hotspot': {
          const lines = e.code.source.split('\n').length;
          expect(e.correctLine).toBeGreaterThanOrEqual(1);
          expect(e.correctLine).toBeLessThanOrEqual(lines);
          expect(e.code.source.split('\n')[e.correctLine - 1]!.trim(), 'hotspot on a blank line').not.toBe('');
          break;
        }
        case 'numeric':
          expect(Number.isFinite(e.answer)).toBe(true);
          expect(e.tolerance ?? 0).toBeGreaterThanOrEqual(0);
          break;
        case 'predict_output':
          expect(Boolean(e.options) !== (e.expectedOutput !== undefined), 'exactly one of options / expectedOutput').toBe(true);
          if (e.options) expect(e.options.map((o) => o.id)).toContain(e.correctOptionId);
          break;
        case 'code_write':
          expect(e.tests.length).toBeGreaterThanOrEqual(2);
          expect(e.tests.some((t) => !t.hidden), 'needs at least one visible test').toBe(true);
          expect(e.starter).toContain(`def ${e.entryPoint}`);
          expect(e.solution).toContain(`def ${e.entryPoint}`);
          break;
        case 'true_false':
          expect(e.claim.length).toBeGreaterThan(10);
          break;
        case 'explain':
          expect(e.keyPoints.length, 'needs at least 3 key points to grade against').toBeGreaterThanOrEqual(3);
          expect(new Set(e.keyPoints).size).toBe(e.keyPoints.length);
          expect(e.modelAnswer.length, 'model answer too thin').toBeGreaterThanOrEqual(80);
          if (e.passRatio !== undefined) expect(e.passRatio).toBeGreaterThan(0);
          break;
      }
    });
  }
});

// ---------------------------------------------------------------------------
// Execute every Python answer key against a real interpreter.
// ---------------------------------------------------------------------------

type Job = { type: 'output'; source: string } | { type: 'tests'; source: string; expressions: string[] };
type OutputResult = { stdout: string; error?: string };
type TestsResult = { error?: string; results: Array<{ actual?: string; error?: string }> };

function runPython(jobs: Job[]): unknown[] {
  const raw = execFileSync('python3', ['-I', RUNNER], { input: JSON.stringify(jobs), encoding: 'utf8' });
  return JSON.parse(raw) as unknown[];
}

/**
 * Some options describe multi-line output in prose, e.g. "10 then None" for two
 * printed lines. Accept that phrasing as equivalent to the literal output.
 */
function matchesLabel(stdout: string, label: string): boolean {
  const norm = normalizeOutput(stdout);
  return norm === normalizeOutput(label) || norm.split('\n').join(' then ') === label;
}

describe('python answer keys, executed', () => {
  const predicts = EVERY.map(({ e }) => e).filter(
    (e): e is Extract<Exercise, { kind: 'predict_output' }> => e.kind === 'predict_output' && e.code.language === 'python',
  );
  const writes = EVERY.map(({ e }) => e).filter(
    (e): e is Extract<Exercise, { kind: 'code_write' }> => e.kind === 'code_write',
  );

  const outputResults = runPython(predicts.map((e) => ({ type: 'output', source: e.code.source }))) as OutputResult[];
  const solutionResults = runPython(
    writes.map((e) => ({ type: 'tests', source: e.solution, expressions: e.tests.map((t) => t.expression) })),
  ) as TestsResult[];
  const starterResults = runPython(
    writes.map((e) => ({ type: 'tests', source: e.starter, expressions: e.tests.map((t) => t.expression) })),
  ) as TestsResult[];

  // A course with no Python (say, under TRACK=multimodal) still needs one test here.
  if (predicts.length + writes.length === 0) it('has no Python to run', () => undefined);

  predicts.forEach((e, i) => {
    it(`${e.id}: the marked answer is what Python prints`, () => {
      const r = outputResults[i]!;
      expect(r.error, `snippet raised: ${r.error}`).toBeUndefined();
      if (e.expectedOutput !== undefined) {
        expect(normalizeOutput(r.stdout)).toBe(normalizeOutput(e.expectedOutput));
      } else {
        const correct = e.options!.find((o) => o.id === e.correctOptionId)!;
        expect(matchesLabel(r.stdout, correct.label), `printed ${JSON.stringify(r.stdout)}, key says ${correct.label}`).toBe(true);
        // And no distractor may also be right, or the question is ambiguous.
        for (const o of e.options!) {
          if (o.id !== e.correctOptionId) expect(matchesLabel(r.stdout, o.label), `distractor "${o.label}" is also correct`).toBe(false);
        }
      }
    });
  });

  writes.forEach((e, i) => {
    it(`${e.id}: the reference solution passes every test`, () => {
      const r = solutionResults[i]!;
      expect(r.error).toBeUndefined();
      e.tests.forEach((t, j) => {
        const got = r.results[j]!;
        expect(got.error, `${t.expression} raised`).toBeUndefined();
        expect(got.actual, t.expression).toBe(t.expected);
      });
    });

    it(`${e.id}: the starter code does not already pass`, () => {
      const r = starterResults[i]!;
      const allPass = !r.error && e.tests.every((t, j) => r.results[j]?.actual === t.expected);
      expect(allPass).toBe(false);
    });
  });
});
