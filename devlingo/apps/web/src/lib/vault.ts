/**
 * The vault for courses written from private code.
 *
 * Those courses ship only as ciphertext (sealed-courses.json, a lazily loaded
 * chunk). Unlocking derives the AES key from the passphrase in this browser and
 * decrypts here; nothing is ever sent anywhere.
 *
 * "Remember this device" keeps the derived key in IndexedDB as a
 * non-extractable CryptoKey: the browser can decrypt with it, but no script can
 * read its bytes back out. The passphrase itself is never stored.
 */

import type { Track } from '@devlingo/core';
import { deriveSealKey, openSealed, SealError, type SealedBundle } from '@devlingo/content';

export { SealError };

const DB = 'devlingo-vault';
const STORE = 'keys';
const KEY_ID = 'courses';
const PUBLIC_ONLY = 'devlingo.publicOnly';

/** What the current page load ended up with. Read by Profile. */
export let vaultState: 'unlocked' | 'public' | 'none' = 'public';

/** `{"v":0}` in sealed-courses.json means this build has no private courses. */
async function loadBundle(): Promise<SealedBundle | null> {
  const mod = (await import('../sealed-courses.json')) as { default: SealedBundle | { v: 0 } };
  return mod.default.v === 1 ? mod.default : null;
}

export async function hasSealedCourses(): Promise<boolean> {
  const has = (await loadBundle()) !== null;
  if (!has) vaultState = 'none';
  return has;
}

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = op(d.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    d.close();
  }
}

/** The learner chose public courses only; don't ask on every launch. */
export function prefersPublicOnly(): boolean {
  try {
    return localStorage.getItem(PUBLIC_ONLY) === '1';
  } catch {
    return false;
  }
}

export function setPublicOnly(on: boolean): void {
  try {
    if (on) localStorage.setItem(PUBLIC_ONLY, '1');
    else localStorage.removeItem(PUBLIC_ONLY);
  } catch {
    // Private mode: the choice just won't stick.
  }
}

/** Open the courses with a key this device remembered, if any. */
export async function openWithSavedKey(): Promise<Track[] | null> {
  let key: CryptoKey | undefined;
  try {
    key = await run<CryptoKey | undefined>('readonly', (s) => s.get(KEY_ID) as IDBRequest<CryptoKey | undefined>);
  } catch {
    return null;
  }
  if (!key) return null;
  const bundle = await loadBundle();
  if (!bundle) return null;
  try {
    const tracks = await openSealed(bundle, key);
    vaultState = 'unlocked';
    return tracks;
  } catch (e) {
    // Re-sealed under a new passphrase: forget the stale key and ask again.
    if (e instanceof SealError) await forgetDevice();
    return null;
  }
}

/** Throws SealError on a wrong passphrase. */
export async function unlock(passphrase: string, remember: boolean): Promise<Track[]> {
  const bundle = await loadBundle();
  if (!bundle) throw new SealError();
  const key = await deriveSealKey(passphrase, bundle);
  const tracks = await openSealed(bundle, key);
  vaultState = 'unlocked';
  setPublicOnly(false);
  if (remember) {
    try {
      await run('readwrite', (s) => s.put(key, KEY_ID));
    } catch {
      // Storage refused (private browsing): unlocked for this visit only.
    }
  }
  return tracks;
}

export async function forgetDevice(): Promise<void> {
  try {
    await run('readwrite', (s) => s.delete(KEY_ID));
  } catch {
    // Nothing stored.
  }
}

/**
 * True when the deployed app is newer than the one running. A page left open
 * (or kept by a home-screen install) holds the courses it loaded; after they
 * are re-sealed under a new passphrase, only a reload can open them.
 */
export async function newerVersionAvailable(): Promise<boolean> {
  const running = document.querySelector<HTMLScriptElement>('script[type="module"][src*="assets/index-"]')?.getAttribute('src');
  if (!running) return false; // dev server: nothing to compare
  try {
    const html = await (await fetch(`./?fresh=${Date.now()}`, { cache: 'no-store' })).text();
    const live = /assets\/index-[^"']+\.js/.exec(html)?.[0];
    return Boolean(live) && !running.endsWith(live!);
  } catch {
    return false; // offline: assume we're current
  }
}
