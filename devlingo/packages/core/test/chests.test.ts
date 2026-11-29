import { describe, it, expect } from 'vitest';
import {
  activeBoost,
  applyChestReward,
  claimQuestChest,
  createRng,
  createUser,
  openChestNode,
  rollChestReward,
  rollUpgrade,
  type Rarity,
} from '../src/index.js';

const NOW = new Date(2026, 10, 29, 12);

describe('chests', () => {
  it('upgrades one step at a time and never past epic', () => {
    const rng = createRng(7);
    const seen = new Set<Rarity>();
    for (let i = 0; i < 400; i++) {
      const r = rollUpgrade('common', rng);
      expect(['common', 'rare']).toContain(r);
      seen.add(r);
      expect(rollUpgrade('epic', rng)).toBe('epic');
    }
    expect(seen).toEqual(new Set(['common', 'rare'])); // both outcomes happen
  });

  it('gives better rewards from rarer chests', () => {
    const rng = createRng(3);
    const avgXp = (r: Rarity) => {
      let sum = 0;
      for (let i = 0; i < 300; i++) {
        const w = rollChestReward(r, rng);
        sum += w.kind === 'xp' ? w.amount : 0;
      }
      return sum / 300;
    };
    expect(rollChestReward('common', rng).kind).toBe('xp');
    expect(avgXp('epic')).toBeGreaterThan(avgXp('common') * 0.6);
    const boosts = Array.from({ length: 200 }, () => rollChestReward('epic', rng)).filter((w) => w.kind === 'boost');
    expect(boosts.length).toBeGreaterThan(0);
    for (const b of boosts) if (b.kind === 'boost') expect(b.multiplier).toBe(2);
  });

  it('runs a boost for its minutes, then stops', () => {
    const u = applyChestReward(createUser({ activeTrackId: 'python', now: NOW }), { kind: 'boost', multiplier: 1.5, minutes: 15 }, NOW);
    expect(activeBoost(u, new Date(NOW.getTime() + 14 * 60_000))?.multiplier).toBe(1.5);
    expect(activeBoost(u, new Date(NOW.getTime() + 16 * 60_000))).toBeNull();
  });

  it('never lets a new boost weaken or shorten one already running', () => {
    let u = applyChestReward(createUser({ activeTrackId: 'python', now: NOW }), { kind: 'boost', multiplier: 2, minutes: 15 }, NOW);
    u = applyChestReward(u, { kind: 'boost', multiplier: 1.5, minutes: 15 }, new Date(NOW.getTime() + 60_000));
    expect(u.boost?.multiplier).toBe(2);
  });

  it('credits XP rewards to today, the total and the league', () => {
    const u = applyChestReward(createUser({ activeTrackId: 'python', now: NOW }), { kind: 'xp', amount: 30 }, NOW);
    expect(u.totalXp).toBe(30);
    expect(u.todayXp).toBe(30);
    expect(u.league.weeklyXp).toBe(30);
  });

  it('claims a finished quest once, through its chest', () => {
    const base = createUser({ activeTrackId: 'python', now: NOW });
    const q = { ...base.quests[0]!, progress: base.quests[0]!.target };
    const user = { ...base, quests: [q, ...base.quests.slice(1)] };
    const once = claimQuestChest(user, q.id, { kind: 'xp', amount: 15 }, NOW);
    expect(once.quests[0]!.claimed).toBe(true);
    expect(once.totalXp).toBe(15);
    expect(claimQuestChest(once, q.id, { kind: 'xp', amount: 15 }, NOW).totalXp).toBe(15);
  });

  it('opens a path chest once', () => {
    const u = openChestNode(createUser({ activeTrackId: 'python', now: NOW }), 'node:c1', { kind: 'xp', amount: 10 }, NOW);
    expect(u.nodes['node:c1']?.complete).toBe(true);
    expect(openChestNode(u, 'node:c1', { kind: 'xp', amount: 10 }, NOW).totalXp).toBe(10);
  });
});
