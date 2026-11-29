/**
 * @devlingo/store -- persistence behind a tiny async key-value interface.
 *
 * The engine never sees storage. The client picks an adapter: IndexedDB on the
 * web, with a localStorage fallback for the browsers and private modes where
 * IndexedDB is unavailable, and memory for tests. A React Native client adds an
 * AsyncStorage adapter of about twenty lines and changes nothing else.
 */

import { migrateUser, refreshOnLoad, type UserState } from '@devlingo/core';

export interface KeyValueStore {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<void>;
}

// ---------------------------------------------------------------------------
// Adapters
// ---------------------------------------------------------------------------

export class MemoryStore implements KeyValueStore {
  private readonly data = new Map<string, string>();

  async get(key: string): Promise<unknown> {
    const raw = this.data.get(key);
    // Round-trip through JSON so tests catch values that would not survive real storage.
    return raw === undefined ? undefined : JSON.parse(raw);
  }

  async set(key: string, value: unknown): Promise<void> {
    this.data.set(key, JSON.stringify(value));
  }

  async delete(key: string): Promise<void> {
    this.data.delete(key);
  }
}

export class LocalStorageStore implements KeyValueStore {
  constructor(
    private readonly storage: Storage,
    private readonly prefix = 'devlingo:',
  ) {}

  async get(key: string): Promise<unknown> {
    const raw = this.storage.getItem(this.prefix + key);
    if (raw === null) return undefined;
    try {
      return JSON.parse(raw);
    } catch {
      return undefined;
    }
  }

  async set(key: string, value: unknown): Promise<void> {
    this.storage.setItem(this.prefix + key, JSON.stringify(value));
  }

  async delete(key: string): Promise<void> {
    this.storage.removeItem(this.prefix + key);
  }
}

/** Minimal IndexedDB wrapper: one database, one object store, no dependencies. */
export class IndexedDbStore implements KeyValueStore {
  private dbPromise: Promise<IDBDatabase> | null = null;

  constructor(
    private readonly factory: IDBFactory,
    private readonly dbName = 'devlingo',
    private readonly storeName = 'kv',
  ) {}

  private open(): Promise<IDBDatabase> {
    this.dbPromise ??= new Promise((resolve, reject) => {
      const request = this.factory.open(this.dbName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(this.storeName)) {
          request.result.createObjectStore(this.storeName);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
      request.onblocked = () => reject(new Error('IndexedDB open blocked by another tab'));
    });
    return this.dbPromise;
  }

  private async run<T>(mode: IDBTransactionMode, op: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, mode);
      const request = op(tx.objectStore(this.storeName));
      // Resolve on transaction completion, not request success: a write is only
      // durable once the transaction commits.
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    });
  }

  async get(key: string): Promise<unknown> {
    return this.run('readonly', (s) => s.get(key));
  }

  async set(key: string, value: unknown): Promise<void> {
    await this.run('readwrite', (s) => s.put(value, key));
  }

  async delete(key: string): Promise<void> {
    await this.run('readwrite', (s) => s.delete(key));
  }
}

/**
 * Pick the best adapter available in a browser. IndexedDB is probed with a real
 * open, because some private modes expose the API and then fail every call.
 */
export async function createBrowserStore(): Promise<KeyValueStore> {
  if (typeof indexedDB !== 'undefined') {
    const store = new IndexedDbStore(indexedDB);
    try {
      await store.get('__probe__');
      return store;
    } catch {
      // Fall through to localStorage.
    }
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem('devlingo:__probe__', '1');
      localStorage.removeItem('devlingo:__probe__');
      return new LocalStorageStore(localStorage);
    } catch {
      // Fall through to memory.
    }
  }
  // Progress will not survive a reload, but the app still works.
  return new MemoryStore();
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

const USER_KEY = 'user';
const EXPORT_FORMAT = 'devlingo-backup';

export class UserRepository {
  constructor(private readonly store: KeyValueStore) {}

  /**
   * Load, migrate and time-refresh the learner. A first run, or a corrupt
   * record, yields a fresh user rather than an error screen.
   */
  async load(now: Date, fallbackTrackId: string): Promise<{
    user: UserState;
    isNew: boolean;
    leagueResult?: ReturnType<typeof refreshOnLoad>['leagueResult'];
  }> {
    let raw: unknown;
    try {
      raw = await this.store.get(USER_KEY);
    } catch {
      raw = undefined;
    }
    const isNew = raw === undefined || raw === null;
    const migrated = migrateUser(raw, now, fallbackTrackId);
    const refreshed = refreshOnLoad(migrated, now);
    return refreshed.leagueResult
      ? { user: refreshed.user, isNew, leagueResult: refreshed.leagueResult }
      : { user: refreshed.user, isNew };
  }

  async save(user: UserState): Promise<void> {
    await this.store.set(USER_KEY, user);
  }

  async reset(): Promise<void> {
    await this.store.delete(USER_KEY);
  }

  /** Serialise progress to a portable JSON backup. */
  exportJson(user: UserState, now: Date): string {
    return JSON.stringify({ format: EXPORT_FORMAT, exportedAt: now.toISOString(), user }, null, 2);
  }

  /**
   * Parse a backup made by `exportJson`. Throws with a readable message on
   * anything that is not one, so the UI can show it directly.
   */
  parseBackup(json: string, now: Date, fallbackTrackId: string): UserState {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error('That file is not valid JSON.');
    }
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      (parsed as { format?: unknown }).format !== EXPORT_FORMAT
    ) {
      throw new Error('That file is not a Devlingo backup.');
    }
    return migrateUser((parsed as { user: unknown }).user, now, fallbackTrackId);
  }
}
export { mergeUsers } from './merge.js';
