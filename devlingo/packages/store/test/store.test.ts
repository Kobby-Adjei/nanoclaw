import { describe, it, expect } from 'vitest';
import { createUser } from '@devlingo/core';
import { MemoryStore, UserRepository } from '../src/index.js';

const NOW = new Date(2026, 2, 2, 10);

describe('UserRepository', () => {
  it('creates a fresh user on first load', async () => {
    const { user, isNew } = await new UserRepository(new MemoryStore()).load(NOW, 'python');
    expect(isNew).toBe(true);
    expect(user.activeTrackId).toBe('python');
    expect(user.hearts.count).toBe(5);
  });

  it('round-trips a saved user', async () => {
    const repo = new UserRepository(new MemoryStore());
    const user = { ...createUser({ activeTrackId: 'ai-ml', now: NOW }), totalXp: 420 };
    await repo.save(user);
    const { user: loaded, isNew } = await repo.load(NOW, 'python');
    expect(isNew).toBe(false);
    expect(loaded.totalXp).toBe(420);
    expect(loaded.activeTrackId).toBe('ai-ml');
  });

  it('fills fields missing from an older saved record', async () => {
    const store = new MemoryStore();
    const legacy = createUser({ activeTrackId: 'python', now: NOW }) as unknown as Record<string, unknown>;
    delete legacy.perfectLessons;
    delete legacy.bestCombo;
    await store.set('user', legacy);
    const { user } = await new UserRepository(store).load(NOW, 'python');
    expect(user.perfectLessons).toBe(0);
    expect(user.bestCombo).toBe(0);
  });

  it('survives a corrupt record by starting fresh', async () => {
    const store = new MemoryStore();
    await store.set('user', 'not an object');
    const { user } = await new UserRepository(store).load(NOW, 'python');
    expect(user.totalXp).toBe(0);
  });

  it('resets the daily counter when loaded on a new day', async () => {
    const repo = new UserRepository(new MemoryStore());
    await repo.save({ ...createUser({ activeTrackId: 'python', now: NOW }), todayXp: 30 });
    const tomorrow = new Date(NOW.getTime() + 86_400_000);
    const { user } = await repo.load(tomorrow, 'python');
    expect(user.todayXp).toBe(0);
  });

  it('exports and re-imports a backup', () => {
    const repo = new UserRepository(new MemoryStore());
    const user = { ...createUser({ activeTrackId: 'python', now: NOW }), totalXp: 99 };
    const restored = repo.parseBackup(repo.exportJson(user, NOW), NOW, 'python');
    expect(restored.totalXp).toBe(99);
  });

  it('rejects files that are not backups', () => {
    const repo = new UserRepository(new MemoryStore());
    expect(() => repo.parseBackup('{oops', NOW, 'python')).toThrow(/not valid JSON/);
    expect(() => repo.parseBackup('{"a":1}', NOW, 'python')).toThrow(/not a Devlingo backup/);
  });
});
