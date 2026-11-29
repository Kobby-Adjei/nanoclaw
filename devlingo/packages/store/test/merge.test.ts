import { describe, it, expect } from 'vitest';
import { createUser, type CardState, type UserState } from '@devlingo/core';
import { mergeUsers } from '../src/index.js';

const NOW = new Date(2026, 10, 20, 10);
const base = (): UserState => createUser({ activeTrackId: 'python', now: NOW });

const card = (id: string, lastReview: string | null, reps: number): CardState => ({
  conceptId: id, stability: reps, difficulty: 5, lastReview, due: '2026-12-01T00:00:00.000Z', phase: 'review', reps, lapses: 0,
});

describe('mergeUsers', () => {
  it('keeps everything earned on either device', () => {
    const phone: UserState = {
      ...base(), totalXp: 300, lessonsCompleted: 6, bestCombo: 9,
      nodes: { 'node:py.u1.l1': { nodeId: 'node:py.u1.l1', completions: 2, complete: true, bestAccuracy: 0.9 } },
      cards: { 'py.types': card('py.types', '2026-11-19T09:00:00.000Z', 3) },
    };
    const laptop: UserState = {
      ...base(), totalXp: 250, lessonsCompleted: 8, bestCombo: 4,
      nodes: {
        'node:py.u1.l1': { nodeId: 'node:py.u1.l1', completions: 1, complete: true, bestAccuracy: 1 },
        'node:sd.u1.l1': { nodeId: 'node:sd.u1.l1', completions: 1, complete: true, bestAccuracy: 0.7 },
      },
      cards: { 'py.types': card('py.types', '2026-11-20T08:00:00.000Z', 4), 'sd.latency': card('sd.latency', '2026-11-18T08:00:00.000Z', 1) },
    };
    const m = mergeUsers(phone, laptop, true);
    expect(m.totalXp).toBe(300);
    expect(m.lessonsCompleted).toBe(8);
    expect(m.bestCombo).toBe(9);
    expect(m.nodes['node:py.u1.l1']).toMatchObject({ completions: 2, complete: true, bestAccuracy: 1 });
    expect(m.nodes['node:sd.u1.l1']?.complete).toBe(true);
    // The card reviewed most recently wins, wherever it was reviewed.
    expect(m.cards['py.types']?.reps).toBe(4);
    expect(Object.keys(m.cards).sort()).toEqual(['py.types', 'sd.latency']);
  });

  it('takes preferences from whichever device saved last', () => {
    const a = { ...base(), name: 'Phone name', dailyGoal: 20 };
    const b = { ...base(), name: 'Laptop name', dailyGoal: 50 };
    expect(mergeUsers(a, b, true).name).toBe('Phone name');
    expect(mergeUsers(a, b, false).dailyGoal).toBe(50);
  });

  it('combines streaks without double counting', () => {
    const a = { ...base(), streak: { current: 3, longest: 10, lastGoalDate: '2026-11-19', freezes: 1, history: ['2026-11-17', '2026-11-18', '2026-11-19'] } };
    const b = { ...base(), streak: { current: 4, longest: 4, lastGoalDate: '2026-11-20', freezes: 0, history: ['2026-11-18', '2026-11-19', '2026-11-20'] } };
    const m = mergeUsers(a, b, true);
    expect(m.streak.current).toBe(4);
    expect(m.streak.longest).toBe(10);
    expect(m.streak.history).toEqual(['2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20']);
  });

  it("adds up today's XP only within the same day", () => {
    const a = { ...base(), todayDate: '2026-11-20', todayXp: 30 };
    const b = { ...base(), todayDate: '2026-11-20', todayXp: 45 };
    const c = { ...base(), todayDate: '2026-11-19', todayXp: 90 };
    expect(mergeUsers(a, b, true).todayXp).toBe(45);
    expect(mergeUsers(a, c, false)).toMatchObject({ todayDate: '2026-11-20', todayXp: 30 });
  });

  it('is idempotent and order-independent for earned progress', () => {
    const a = { ...base(), totalXp: 100, nodes: { x: { nodeId: 'x', completions: 1, complete: true, bestAccuracy: 0.5 } } };
    const b = { ...base(), totalXp: 200, nodes: { y: { nodeId: 'y', completions: 1, complete: true, bestAccuracy: 0.8 } } };
    const ab = mergeUsers(a, b, true);
    expect(mergeUsers(ab, ab, true)).toEqual(ab);
    const ba = mergeUsers(b, a, false);
    expect(ba.totalXp).toBe(ab.totalXp);
    expect(ba.nodes).toEqual(ab.nodes);
  });
});
