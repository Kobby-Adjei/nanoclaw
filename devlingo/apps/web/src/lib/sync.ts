/**
 * Progress sync: an encrypted copy of the learner's progress in Supabase,
 * reachable from any device that knows the sync code.
 *
 * There are no accounts. The sync code never leaves the device; from it we
 * derive three independent secrets with HKDF:
 *
 *   id    which row is ours (the server indexes by it)
 *   auth  proves we may write; the server keeps only its SHA-256
 *   key   AES-256-GCM key; the server only ever sees ciphertext
 *
 * The table has row-level security with no policies, so the three narrow
 * functions (sync_get, sync_put, sync_delete) are the only way in. Writes use
 * optimistic concurrency: on a version clash we pull, merge, and try again.
 */

import { useSyncExternalStore } from 'react';
import type { UserState } from '@devlingo/core';
import { generatePassphrase, normalizePassphrase } from '@devlingo/content';
import { mergeUsers } from '@devlingo/store';

// The project URL and its publishable key are meant to ship in clients: they
// grant nothing beyond calling the three functions above.
const API = 'https://whjxaneihzygfxaxkwty.supabase.co/rest/v1/rpc/';
const PUBLISHABLE_KEY = 'sb_publishable__ch5ZGb6OwSSWSBYeYHjyQ_tLmhG37V';

const LOCAL = 'devlingo.sync';
const subtle = () => globalThis.crypto.subtle;

interface Local {
  code: string;
  version: number;
  lastSyncedAt: string | null;
}

interface Envelope {
  v: 1;
  savedAt: string;
  user: UserState;
}

// ---------------------------------------------------------------------------
// Status, for the Profile screen
// ---------------------------------------------------------------------------

export type SyncStatus =
  | { on: false }
  | { on: true; state: 'idle' | 'syncing' | 'ok' | 'offline' | 'error'; lastSyncedAt: string | null; message?: string };

let status: SyncStatus = readLocal() ? { on: true, state: 'idle', lastSyncedAt: readLocal()!.lastSyncedAt } : { on: false };
const listeners = new Set<() => void>();
function setStatus(s: SyncStatus) {
  status = s;
  listeners.forEach((l) => l());
}
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
  );
}

// ---------------------------------------------------------------------------
// Local settings
// ---------------------------------------------------------------------------

function readLocal(): Local | null {
  try {
    const raw = localStorage.getItem(LOCAL);
    return raw ? (JSON.parse(raw) as Local) : null;
  } catch {
    return null;
  }
}
function writeLocal(l: Local | null) {
  try {
    if (l) localStorage.setItem(LOCAL, JSON.stringify(l));
    else localStorage.removeItem(LOCAL);
  } catch {
    // Private mode: sync works for this visit only.
  }
}

export function syncCode(): string | null {
  return readLocal()?.code ?? null;
}

/** A new code: five groups of five, ~124 bits, the same shape as a passphrase. */
export const newSyncCode = generatePassphrase;

/** Codes are generated long and random; refuse anything too short to be one. */
export function isPlausibleCode(code: string): boolean {
  return normalizePassphrase(code).length >= 20;
}

// ---------------------------------------------------------------------------
// Crypto
// ---------------------------------------------------------------------------

const enc = (s: string) => new TextEncoder().encode(s);
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

interface Secrets {
  id: string;
  auth: string;
  key: CryptoKey;
}

async function derive(code: string): Promise<Secrets> {
  const base = await subtle().importKey('raw', enc(`devlingo-sync:${normalizePassphrase(code)}`), 'HKDF', false, ['deriveBits', 'deriveKey']);
  const params = (info: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: enc('devlingo-sync-v1'), info: enc(info) });
  const [id, auth, key] = await Promise.all([
    subtle().deriveBits(params('id'), base, 256),
    subtle().deriveBits(params('auth'), base, 256),
    subtle().deriveKey(params('key'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
  ]);
  return { id: hex(id), auth: hex(auth), key };
}

async function seal(env: Envelope, key: CryptoKey): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, key, enc(JSON.stringify(env))));
  return `${b64(iv)}.${b64(ct)}`;
}

async function open(blob: string, key: CryptoKey): Promise<Envelope> {
  const [iv, ct] = blob.split('.');
  const plain = await subtle().decrypt({ name: 'AES-GCM', iv: unb64(iv!) }, key, unb64(ct!));
  return JSON.parse(new TextDecoder().decode(plain)) as Envelope;
}

// ---------------------------------------------------------------------------
// Server calls
// ---------------------------------------------------------------------------

class SyncError extends Error {}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API + fn, {
      method: 'POST',
      headers: { apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      keepalive: fn === 'sync_put' && JSON.stringify(args).length < 60_000,
    });
  } catch {
    throw new SyncError('offline');
  }
  if (!res.ok) throw new SyncError(res.status === 403 || res.status === 401 ? 'denied' : `server ${res.status}`);
  return (await res.json()) as T;
}

// ---------------------------------------------------------------------------
// Sync
// ---------------------------------------------------------------------------

/**
 * Pull, merge, push. Returns the merged progress, which the caller adopts if
 * it differs from what it has. Safe to call at any time and repeatedly.
 */
export async function syncNow(local: UserState, localSavedAt: string, code = syncCode()): Promise<UserState> {
  if (!code) return local;
  const settings = readLocal() ?? { code, version: 0, lastSyncedAt: null };
  setStatus({ on: true, state: 'syncing', lastSyncedAt: settings.lastSyncedAt });
  try {
    const s = await derive(code);
    let mine = local;
    for (let attempt = 0; attempt < 4; attempt++) {
      const rows = await rpc<Array<{ blob: string; version: number }>>('sync_get', { p_id: s.id });
      const row = rows[0];
      let merged = mine;
      let expected = 0;
      if (row) {
        let theirs: Envelope;
        try {
          theirs = await open(row.blob, s.key);
        } catch {
          throw new SyncError('That sync code does not match the saved progress.');
        }
        merged = mergeUsers(mine, theirs.user, localSavedAt >= theirs.savedAt);
        expected = row.version;
        // Nothing new to send: the cloud copy already has all of this.
        if (JSON.stringify(merged) === JSON.stringify(theirs.user)) {
          return done(code, row.version, merged);
        }
      }
      const blob = await seal({ v: 1, savedAt: new Date().toISOString(), user: merged }, s.key);
      const version = await rpc<number>('sync_put', { p_id: s.id, p_auth: s.auth, p_blob: blob, p_expected: expected });
      if (version > 0) return done(code, version, merged);
      mine = merged; // another device wrote first: pull again and merge on top
    }
    throw new SyncError('Too many devices saving at once. Try again in a moment.');
  } catch (e) {
    const offline = e instanceof SyncError && e.message === 'offline';
    setStatus({
      on: true,
      state: offline ? 'offline' : 'error',
      lastSyncedAt: settings.lastSyncedAt,
      message: offline ? undefined : e instanceof Error ? e.message : String(e),
    });
    throw e;
  }
}

function done(code: string, version: number, user: UserState): UserState {
  const lastSyncedAt = new Date().toISOString();
  writeLocal({ code, version, lastSyncedAt });
  setStatus({ on: true, state: 'ok', lastSyncedAt });
  return user;
}

/** Start syncing this device with a code (new or from another device). */
export async function turnOn(code: string, local: UserState, localSavedAt: string): Promise<UserState> {
  const merged = await syncNow(local, localSavedAt, code);
  return merged;
}

/** Stop syncing on this device. Optionally delete the cloud copy too. */
export async function turnOff(deleteCloudCopy: boolean): Promise<void> {
  const code = syncCode();
  if (code && deleteCloudCopy) {
    const s = await derive(code);
    await rpc<boolean>('sync_delete', { p_id: s.id, p_auth: s.auth });
  }
  writeLocal(null);
  setStatus({ on: false });
}
