import { describe, it, expect } from 'vitest';
import {
  startSession, submitAnswer, sessionProgress, currentExercise, summarize, revealHint,
  commitSession, createUser, buildContentIndex, gradeAnswer, normalizeOutput,
  nodeStatus, activeNodeId, openChest, claimQuest, buildPracticeSession, dueCount,
  createRng, Rating,
  type Exercise, type Track, type Answer,
} from '../src/index.js';

const NOW = new Date(2026, 2, 2, 10, 0);

function tf(id: string, isTrue: boolean, concept = 'c1'): Exercise {
  return { id, kind: 'true_false', claim: id, isTrue, conceptIds: [concept], difficulty: 'easy', explanation: 'x' };
}

/** The answer that grades correct for a given exercise. */
function rightAnswer(ex: Exercise): Answer {
  if (ex.kind === 'true_false') return { kind: 'true_false', value: ex.isTrue };
  throw new Error('test helper only handles true_false');
}
function wrongAnswer(ex: Exercise): Answer {
  if (ex.kind === 'true_false') return { kind: 'true_false', value: !ex.isTrue };
  throw new Error('test helper only handles true_false');
}

const track: Track = {
  id: 't', title: 'T', subtitle: '', icon: '', color: 'green',
  concepts: [{ id: 'c1', name: 'one' }, { id: 'c2', name: 'two' }],
  units: [{
    id: 'u1', index: 1, title: 'U1', description: '', color: 'green',
    nodes: [
      { kind: 'lesson', id: 'n1', lesson: { id: 'l1', title: 'L1', exercises: [tf('e1', true), tf('e2', false), tf('e3', true, 'c2')] } },
      { kind: 'chest', id: 'n2', xp: 20 },
      { kind: 'lesson', id: 'n3', lesson: { id: 'l3', title: 'L3', exercises: [tf('e4', true, 'c2')] } },
      { kind: 'trophy', id: 'n4', title: 'Done' },
    ],
  }],
};
const index = buildContentIndex([track]);
const lesson1 = (track.units[0]!.nodes[0] as Extract<Track['units'][0]['nodes'][0], { kind: 'lesson' }>).lesson;

function begin(hearts = 5) {
  return startSession({
    kind: 'lesson', nodeId: 'n1', trackId: 't', exercises: lesson1.exercises,
    hearts, heartsUnlimited: false, now: NOW, rng: createRng(1),
  });
}

describe('session machine', () => {
  it('a clean run clears every exercise and completes', () => {
    let s = begin();
    while (s.status === 'active') s = submitAnswer(s, rightAnswer(currentExercise(s)!), 3000).session;
    expect(s.status).toBe('complete');
    expect(sessionProgress(s)).toBe(1);
    expect(summarize(s, NOW).perfect).toBe(true);
  });

  it('a wrong answer does not advance the bar and requeues the exercise at the back', () => {
    const s0 = begin();
    const first = currentExercise(s0)!;
    const r = submitAnswer(s0, wrongAnswer(first), 3000);
    expect(r.heartLost).toBe(true);
    expect(r.session.hearts).toBe(4);
    expect(sessionProgress(r.session)).toBe(0);
    expect(r.session.queue.at(-1)!.id).toBe(first.id);
    expect(r.rating).toBe(Rating.Again);
  });

  it('a first miss is tried again on the spot, without revealing; a second miss requeues', () => {
    const choice = (id: string): Exercise => ({
      id, kind: 'choice', prompt: id, conceptIds: ['c1'], difficulty: 'easy', explanation: 'x',
      options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }], correctOptionId: 'a',
    });
    const s0 = startSession({
      kind: 'lesson', nodeId: 'n1', trackId: 't', exercises: [choice('q1'), choice('q2')],
      hearts: 5, heartsUnlimited: false, now: NOW, rng: createRng(1), keepOrder: true,
    });
    const miss = submitAnswer(s0, { kind: 'choice', optionId: 'b' }, 3000);
    expect(miss.retry).toBe(true);
    expect(miss.heartLost).toBe(true);
    expect(currentExercise(miss.session)!.id).toBe('q1');
    expect(miss.session.retrying).toBe(true);
    expect(miss.session.mistakeIds).toEqual(['q1']);
    expect(miss.session.combo).toBe(0);

    // Right on the retry: cleared, still counted as a mistake for review.
    const fixed = submitAnswer(miss.session, { kind: 'choice', optionId: 'a' }, 3000);
    expect(fixed.retry).toBe(false);
    expect(fixed.session.retrying).toBe(false);
    expect(currentExercise(fixed.session)!.id).toBe('q2');
    expect(sessionProgress(fixed.session)).toBe(0.5);
    expect(summarize(fixed.session, NOW).perfect).toBe(false);

    // Wrong twice: the answer is shown and the question goes to the back.
    const again = submitAnswer(miss.session, { kind: 'choice', optionId: 'c' }, 3000);
    expect(again.retry).toBe(false);
    expect(again.session.retrying).toBe(false);
    expect(again.session.queue.map((e) => e.id)).toEqual(['q2', 'q1']);
    expect(again.session.hearts).toBe(3);
  });

  it('never retries a true/false on the spot: the second try would be a giveaway', () => {
    const r = submitAnswer(begin(), wrongAnswer(currentExercise(begin())!), 3000);
    expect(r.retry).toBe(false);
  });

  it('does not offer a retry on the answer that empties the hearts', () => {
    const choice: Exercise = {
      id: 'q', kind: 'choice', prompt: 'q', conceptIds: ['c1'], difficulty: 'easy', explanation: 'x',
      options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }], correctOptionId: 'a',
    };
    const s = startSession({ kind: 'lesson', nodeId: 'n1', trackId: 't', exercises: [choice], hearts: 1, heartsUnlimited: false, now: NOW, rng: createRng(1) });
    const r = submitAnswer(s, { kind: 'choice', optionId: 'b' }, 3000);
    expect(r.retry).toBe(false);
    expect(r.ended).toBe('failed');
  });

  it('cannot finish without eventually answering every missed exercise right', () => {
    let s = begin();
    s = submitAnswer(s, wrongAnswer(currentExercise(s)!), 3000).session;
    let steps = 0;
    while (s.status === 'active') {
      s = submitAnswer(s, rightAnswer(currentExercise(s)!), 3000).session;
      steps += 1;
    }
    expect(steps).toBe(3); // 2 untouched + 1 requeued
    expect(s.cleared).toBe(3);
    const summary = summarize(s, NOW);
    expect(summary.mistakes).toBe(1);
    expect(summary.firstTryCorrect).toBe(2);
    expect(summary.accuracy).toBeCloseTo(2 / 3);
    expect(summary.perfect).toBe(false);
  });

  it('fails the session when hearts run out', () => {
    let s = begin(2);
    s = submitAnswer(s, wrongAnswer(currentExercise(s)!), 3000).session;
    const r = submitAnswer(s, wrongAnswer(currentExercise(s)!), 3000);
    expect(r.ended).toBe('failed');
    expect(r.session.status).toBe('failed');
    expect(() => submitAnswer(r.session, { kind: 'true_false', value: true }, 1)).toThrow();
  });

  it('never fails when hearts are unlimited', () => {
    let s = startSession({ kind: 'lesson', nodeId: 'n1', trackId: 't', exercises: lesson1.exercises, hearts: 1, heartsUnlimited: true, now: NOW, rng: createRng(1) });
    for (let i = 0; i < 6; i += 1) s = submitAnswer(s, wrongAnswer(currentExercise(s)!), 3000).session;
    expect(s.status).toBe('active');
    expect(s.hearts).toBe(1);
  });

  it('tracks combos and resets on a miss', () => {
    let s = begin();
    s = submitAnswer(s, rightAnswer(currentExercise(s)!), 3000).session;
    s = submitAnswer(s, rightAnswer(currentExercise(s)!), 3000).session;
    expect(s.combo).toBe(2);
    s = submitAnswer(s, wrongAnswer(currentExercise(s)!), 3000).session;
    expect(s.combo).toBe(0);
    expect(s.maxCombo).toBe(2);
  });

  it('downgrades a hinted correct answer to Hard', () => {
    const s = revealHint(begin());
    const r = submitAnswer(s, rightAnswer(currentExercise(s)!), 3000);
    expect(r.grade.correct).toBe(true);
    expect(r.rating).toBe(Rating.Hard);
    expect(r.session.hintUsed).toBe(false); // reset for the next exercise
  });

  it('a requeued attempt is not counted as a first attempt', () => {
    let s = begin();
    const first = currentExercise(s)!;
    s = submitAnswer(s, wrongAnswer(first), 3000).session;
    while (currentExercise(s)!.id !== first.id) s = submitAnswer(s, rightAnswer(currentExercise(s)!), 3000).session;
    s = submitAnswer(s, rightAnswer(first), 3000).session;
    const attempts = s.answers.filter((a) => a.exerciseId === first.id);
    expect(attempts.map((a) => a.firstAttempt)).toEqual([true, false]);
  });
});

describe('skipExercise', () => {
  it('drops the current exercise and shrinks the denominator', async () => {
    const { skipExercise } = await import('../src/index.js');
    let s = begin();
    s = skipExercise(s);
    expect(s.totalUnique).toBe(2);
    expect(s.queue).toHaveLength(2);
    while (s.status === 'active') s = submitAnswer(s, rightAnswer(currentExercise(s)!), 3000).session;
    expect(sessionProgress(s)).toBe(1);
  });
});

describe('commitSession', () => {
  function playClean() {
    let s = begin();
    while (s.status === 'active') s = submitAnswer(s, rightAnswer(currentExercise(s)!), 3000).session;
    return s;
  }

  it('awards XP, completes the node, and unlocks the next', () => {
    const user = createUser({ activeTrackId: 't', now: NOW });
    expect(activeNodeId(user, index, 't')).toBe('n1');
    const { user: next, rewards } = commitSession(user, playClean(), index, NOW, createRng(2));
    expect(rewards.xp.total).toBe(15);
    expect(next.totalXp).toBe(15);
    expect(next.todayXp).toBe(15);
    expect(next.league.weeklyXp).toBe(15);
    expect(next.lessonsCompleted).toBe(1);
    expect(next.perfectLessons).toBe(1);
    expect(nodeStatus(next, index, 't', 'n1')).toBe('complete');
    expect(nodeStatus(next, index, 't', 'n2')).toBe('active');
    expect(nodeStatus(next, index, 't', 'n3')).toBe('locked');
  });

  it('multiplies XP while a chest boost is running, and shows it as its own line', () => {
    const boosted = { ...createUser({ activeTrackId: 't', now: NOW }), boost: { multiplier: 2, until: new Date(NOW.getTime() + 60_000).toISOString() } };
    const { user: next, rewards } = commitSession(boosted, playClean(), index, NOW, createRng(2));
    expect(rewards.xp.total).toBe(30);
    expect(rewards.xp.items.at(-1)).toMatchObject({ label: 'XP boost ×2', xp: 15 });
    expect(next.totalXp).toBe(30);
    const expired = { ...boosted, boost: { multiplier: 2, until: new Date(NOW.getTime() - 1).toISOString() } };
    expect(commitSession(expired, playClean(), index, NOW, createRng(2)).rewards.xp.total).toBe(15);
  });

  it('creates FSRS cards for every concept touched', () => {
    const { user } = commitSession(createUser({ activeTrackId: 't', now: NOW }), playClean(), index, NOW, createRng(2));
    expect(Object.keys(user.cards).sort()).toEqual(['c1', 'c2']);
    expect(user.cards.c1!.reps).toBeGreaterThan(0);
    expect(user.cards.c1!.phase).toBe('review');
  });

  it('extends the streak on any finished lesson, even short of the XP goal', () => {
    const user = createUser({ activeTrackId: 't', now: NOW, dailyGoal: 50 });
    const { user: next, rewards } = commitSession(user, playClean(), index, NOW, createRng(2));
    expect(rewards.goalReachedNow).toBe(false);
    expect(rewards.streakAdvance?.extended).toBe(true);
    expect(next.streak.current).toBe(1);
  });

  it('reports the daily goal separately from the streak', () => {
    const user = createUser({ activeTrackId: 't', now: NOW, dailyGoal: 10 });
    const { rewards } = commitSession(user, playClean(), index, NOW, createRng(2));
    expect(rewards.goalReachedNow).toBe(true);
  });

  it('does not extend the streak for a failed session', () => {
    let s = begin(1);
    s = submitAnswer(s, wrongAnswer(currentExercise(s)!), 3000).session;
    const { user, rewards } = commitSession(createUser({ activeTrackId: 't', now: NOW }), s, index, NOW, createRng(2));
    expect(rewards.streakAdvance).toBeNull();
    expect(user.streak.current).toBe(0);
  });

  it('commits card reviews but no XP or completion for a failed session', () => {
    let s = begin(1);
    s = submitAnswer(s, wrongAnswer(currentExercise(s)!), 3000).session;
    expect(s.status).toBe('failed');
    const user = createUser({ activeTrackId: 't', now: NOW });
    const { user: next, rewards } = commitSession(user, s, index, NOW, createRng(2));
    expect(rewards.xp.total).toBe(0);
    expect(next.totalXp).toBe(0);
    expect(next.nodes.n1).toBeUndefined();
    expect(Object.keys(next.cards).length).toBeGreaterThan(0);
    expect(next.hearts.count).toBe(4);
    expect(next.hearts.nextRegenAt).not.toBeNull();
  });

  it('does not mutate the input user', () => {
    const user = createUser({ activeTrackId: 't', now: NOW });
    const snapshot = JSON.stringify(user);
    commitSession(user, playClean(), index, NOW, createRng(2));
    expect(JSON.stringify(user)).toBe(snapshot);
  });

  it('records per-kind accuracy from first attempts only', () => {
    let s = begin();
    s = submitAnswer(s, wrongAnswer(currentExercise(s)!), 3000).session;
    while (s.status === 'active') s = submitAnswer(s, rightAnswer(currentExercise(s)!), 3000).session;
    const { user } = commitSession(createUser({ activeTrackId: 't', now: NOW }), s, index, NOW, createRng(2));
    expect(user.kindStats.true_false).toEqual({ seen: 3, correct: 2 });
  });

  it('opens a chest exactly once', () => {
    const user = createUser({ activeTrackId: 't', now: NOW });
    const once = openChest(user, 'n2', 20, NOW);
    const twice = openChest(once, 'n2', 20, NOW);
    expect(once.totalXp).toBe(20);
    expect(twice.totalXp).toBe(20);
  });

  it('claims a finished quest once', () => {
    const user = createUser({ activeTrackId: 't', now: NOW });
    const q = { ...user.quests[0]!, progress: user.quests[0]!.target };
    const ready = { ...user, quests: [q, ...user.quests.slice(1)] };
    const claimed = claimQuest(ready, q.id, NOW);
    expect(claimed.totalXp).toBe(q.xpReward);
    expect(claimQuest(claimed, q.id, NOW).totalXp).toBe(q.xpReward);
  });
});

describe('practice selection', () => {
  it('surfaces due concepts after they come due', () => {
    let s = begin();
    while (s.status === 'active') s = submitAnswer(s, rightAnswer(currentExercise(s)!), 3000).session;
    const { user } = commitSession(createUser({ activeTrackId: 't', now: NOW }), s, index, NOW, createRng(2));
    expect(dueCount(user, NOW)).toBe(0);
    const later = new Date(NOW.getTime() + 60 * 86_400_000);
    expect(dueCount(user, later)).toBe(2);
    const practice = buildPracticeSession(index, user, later, createRng(3));
    expect(practice.isFallback).toBe(false);
    expect(practice.exercises.length).toBe(2);
    expect(new Set(practice.targetedConcepts)).toEqual(new Set(['c1', 'c2']));
  });

  it('falls back to weakest known concepts when nothing is due', () => {
    let s = begin();
    while (s.status === 'active') s = submitAnswer(s, rightAnswer(currentExercise(s)!), 3000).session;
    const { user } = commitSession(createUser({ activeTrackId: 't', now: NOW }), s, index, NOW, createRng(2));
    const practice = buildPracticeSession(index, user, NOW, createRng(3));
    expect(practice.isFallback).toBe(true);
    expect(practice.exercises.length).toBeGreaterThan(0);
  });

  it('never serves concepts the learner has not been taught', () => {
    const practice = buildPracticeSession(index, createUser({ activeTrackId: 't', now: NOW }), NOW, createRng(3));
    expect(practice.exercises).toHaveLength(0);
  });
});

describe('grading', () => {
  const base = { id: 'x', conceptIds: ['c'], difficulty: 'easy' as const, explanation: '' };

  it('grades assemble with alternate solutions', () => {
    const ex: Exercise = { ...base, kind: 'assemble', prompt: '', tokens: ['a', 'b', 'c'], solution: ['a', 'b'], alternateSolutions: [['b', 'a']] };
    expect(gradeAnswer(ex, { kind: 'assemble', tokens: ['b', 'a'] }).correct).toBe(true);
    expect(gradeAnswer(ex, { kind: 'assemble', tokens: ['a', 'c'] }).credit).toBe(0.5);
  });

  it('grades multi-choice as a set and penalises wrong picks', () => {
    const ex: Exercise = { ...base, kind: 'multi_choice', prompt: '', options: [{ id: 'a', label: '' }, { id: 'b', label: '' }, { id: 'c', label: '' }], correctOptionIds: ['a', 'b'] };
    expect(gradeAnswer(ex, { kind: 'multi_choice', optionIds: ['b', 'a'] }).correct).toBe(true);
    expect(gradeAnswer(ex, { kind: 'multi_choice', optionIds: ['a', 'c'] }).credit).toBe(0);
  });

  it('grades numeric within tolerance', () => {
    const ex: Exercise = { ...base, kind: 'numeric', prompt: '', answer: 0.5, tolerance: 0.01 };
    expect(gradeAnswer(ex, { kind: 'numeric', value: 0.505 }).correct).toBe(true);
    expect(gradeAnswer(ex, { kind: 'numeric', value: 0.52 }).correct).toBe(false);
  });

  it('rejects design builds that include a trap component', () => {
    const ex: Exercise = { ...base, kind: 'design_build', prompt: '', palette: [{ id: 'lb', label: 'Load balancer', icon: '' }, { id: 'db', label: 'DB', icon: '' }, { id: 'ftp', label: 'FTP server', icon: '' }], requiredIds: ['lb', 'db'], trapIds: ['ftp'] };
    expect(gradeAnswer(ex, { kind: 'design_build', selectedIds: ['lb', 'db'] }).correct).toBe(true);
    const trapped = gradeAnswer(ex, { kind: 'design_build', selectedIds: ['lb', 'db', 'ftp'] });
    expect(trapped.correct).toBe(false);
    expect(trapped.detail).toContain('FTP server');
  });

  it('normalises whitespace in free-text output but not content', () => {
    expect(normalizeOutput('  [1,  2]\n  3  \n')).toBe('[1, 2]\n3');
    const ex: Exercise = { ...base, kind: 'predict_output', prompt: '', code: { language: 'python', source: '' }, expectedOutput: '[1, 2]' };
    expect(gradeAnswer(ex, { kind: 'predict_output', text: '[1,  2] ' }).correct).toBe(true);
    expect(gradeAnswer(ex, { kind: 'predict_output', text: '[2, 1]' }).correct).toBe(false);
  });

  it('reports the first failing test for code_write', () => {
    const ex: Exercise = { ...base, kind: 'code_write', prompt: '', language: 'python', starter: '', entryPoint: 'f', tests: [], solution: '' };
    const g = gradeAnswer(ex, { kind: 'code_write', source: '', results: [
      { expression: 'f(1)', expected: '2', actual: '2', passed: true },
      { expression: 'f(2)', expected: '4', actual: '3', passed: false },
    ] });
    expect(g.correct).toBe(false);
    expect(g.credit).toBe(0.5);
    expect(g.detail).toBe('f(2) gave 3, expected 4');
  });

  it('clears match pairs even with mismatched taps, but with reduced credit', () => {
    const ex: Exercise = { ...base, kind: 'match_pairs', prompt: '', pairs: [{ id: 'a', left: '1', right: 'x' }, { id: 'b', left: '2', right: 'y' }, { id: 'c', left: '3', right: 'z' }, { id: 'd', left: '4', right: 'w' }] };
    expect(gradeAnswer(ex, { kind: 'match_pairs', wrongTaps: 0 })).toEqual({ correct: true, credit: 1 });
    const shaky = gradeAnswer(ex, { kind: 'match_pairs', wrongTaps: 1 });
    expect(shaky.correct).toBe(true);
    expect(shaky.credit).toBe(0.75);
  });

  it('grades explain answers by the share of key points covered', () => {
    const ex: Exercise = { ...base, kind: 'explain', prompt: 'Why?', keyPoints: ['a', 'b', 'c', 'd', 'e'], modelAnswer: 'x' };
    expect(gradeAnswer(ex, { kind: 'explain', response: '', hitPoints: [0, 1, 2] })).toMatchObject({ correct: true, credit: 0.6 });
    expect(gradeAnswer(ex, { kind: 'explain', response: '', hitPoints: [0, 1] }).correct).toBe(false);
    // Duplicates and out-of-range indices cannot inflate the score.
    expect(gradeAnswer(ex, { kind: 'explain', response: '', hitPoints: [0, 0, 0, 9, -1] }).credit).toBe(0.2);
  });

  it('honours a custom pass ratio for explain answers', () => {
    const ex: Exercise = { ...base, kind: 'explain', prompt: 'Why?', keyPoints: ['a', 'b', 'c', 'd'], modelAnswer: 'x', passRatio: 1 };
    expect(gradeAnswer(ex, { kind: 'explain', response: '', hitPoints: [0, 1, 2] }).correct).toBe(false);
    expect(gradeAnswer(ex, { kind: 'explain', response: '', hitPoints: [0, 1, 2, 3] }).correct).toBe(true);
  });

  it('throws on a kind mismatch rather than silently grading wrong', () => {
    expect(() => gradeAnswer(tf('a', true), { kind: 'numeric', value: 1 })).toThrow(/does not match/);
  });
});

describe('lesson order', () => {
  it('keeps the authored order when asked (a first play teaches in sequence)', () => {
    const ids = lesson1.exercises.map((e) => e.id);
    for (let seed = 1; seed < 6; seed++) {
      const s = startSession({ kind: 'lesson', nodeId: 'n1', trackId: 't', exercises: lesson1.exercises, hearts: 5, heartsUnlimited: false, now: NOW, rng: createRng(seed), keepOrder: true });
      expect(s.queue.map((e) => e.id)).toEqual(ids);
    }
  });

  it('shuffles replays', () => {
    const ids = lesson1.exercises.map((e) => e.id).join();
    const orders = new Set(
      [1, 2, 3, 4, 5, 6].map((seed) =>
        startSession({ kind: 'lesson', nodeId: 'n1', trackId: 't', exercises: lesson1.exercises, hearts: 5, heartsUnlimited: false, now: NOW, rng: createRng(seed) }).queue.map((e) => e.id).join(),
      ),
    );
    expect([...orders].some((o) => o !== ids)).toBe(true);
  });
});

