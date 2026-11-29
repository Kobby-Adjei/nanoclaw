/**
 * Sealed courses: tracks shipped as ciphertext.
 *
 * Some courses are written from private code. The repository and the deployed
 * site are public, so those tracks are encrypted before they are committed and
 * only ever decrypted in the learner's browser, with a passphrase that never
 * leaves it.
 *
 *   key        = PBKDF2-SHA256(passphrase, random 16-byte salt, 600 000 rounds)
 *   ciphertext = AES-256-GCM(key, random 12-byte IV, JSON of the tracks)
 *
 * GCM authenticates as well as encrypts, so a wrong passphrase or a tampered
 * file fails loudly instead of yielding garbage. The iteration count follows
 * OWASP's current guidance for PBKDF2-SHA256; it makes each passphrase guess
 * cost real CPU time. The passphrase itself is generated long and random, which
 * is what actually keeps the ciphertext safe.
 *
 * Uses only WebCrypto, so the same code seals in Node and opens in the browser.
 */

import type { Track } from '@devlingo/core';

export interface SealedBundle {
  v: 1;
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  /** base64 */
  salt: string;
  /** base64 */
  iv: string;
  /** base64 AES-256-GCM ciphertext, tag appended. */
  ct: string;
}

export const SEAL_ITERATIONS = 600_000;

const subtle = () => globalThis.crypto.subtle;

function toB64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromB64(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/**
 * Passphrases are lowercase words or groups joined by hyphens, typed on phone
 * keyboards that capitalise, insert spaces, and swap a hyphen for a dash. Only
 * the letters and digits carry meaning, so sealing and opening keep just those:
 * "Kobby rabbit – muffin" and "kobby-rabbit-muffin" are the same passphrase.
 */
export function normalizePassphrase(passphrase: string): string {
  return passphrase.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

/** A new random passphrase: five groups of five from an unambiguous alphabet, ~124 bits. */
export function generatePassphrase(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'; // no 0/o, 1/l/i
  const groups: string[] = [];
  for (let g = 0; g < 5; g++) {
    let s = '';
    while (s.length < 5) {
      const [b] = globalThis.crypto.getRandomValues(new Uint8Array(1));
      // Rejection sampling keeps every character equally likely.
      if (b! < 248) s += alphabet[b! % 31];
    }
    groups.push(s);
  }
  return groups.join('-');
}

/**
 * Derive the AES key for a bundle. Non-extractable by default, so a key kept on
 * a device (IndexedDB stores CryptoKey objects as-is) can decrypt but can never
 * be read back out as bytes.
 */
export async function deriveSealKey(
  passphrase: string,
  bundle: Pick<SealedBundle, 'salt' | 'iterations'>,
  extractable = false,
): Promise<CryptoKey> {
  const material = await subtle().importKey('raw', new TextEncoder().encode(normalizePassphrase(passphrase)), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return subtle().deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromB64(bundle.salt), iterations: bundle.iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    extractable,
    ['encrypt', 'decrypt'],
  );
}

/**
 * Encrypt tracks. Pass `keepSalt` (the previous bundle's salt, same passphrase)
 * when re-sealing updated courses: the derived key then stays the same, so
 * devices that remembered it keep working. The IV is always fresh, which is
 * what AES-GCM requires.
 */
export async function sealTracks(tracks: Track[], passphrase: string, keepSalt?: string): Promise<SealedBundle> {
  const salt = keepSalt ?? toB64(globalThis.crypto.getRandomValues(new Uint8Array(16)));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const head = { v: 1 as const, kdf: 'PBKDF2-SHA256' as const, iterations: SEAL_ITERATIONS, salt };
  const key = await deriveSealKey(passphrase, head);
  const plain = new TextEncoder().encode(JSON.stringify(tracks));
  const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, key, plain));
  return { ...head, iv: toB64(iv), ct: toB64(ct) };
}

/** Thrown when the key is wrong or the bundle was altered. */
export class SealError extends Error {
  constructor() {
    super('Wrong passphrase, or the sealed courses are damaged.');
    this.name = 'SealError';
  }
}

export async function openSealed(bundle: SealedBundle, key: CryptoKey): Promise<Track[]> {
  if (bundle.v !== 1 || bundle.kdf !== 'PBKDF2-SHA256') throw new Error(`Unsupported sealed bundle v${String(bundle.v)}`);
  let plain: ArrayBuffer;
  try {
    plain = await subtle().decrypt({ name: 'AES-GCM', iv: fromB64(bundle.iv) }, key, fromB64(bundle.ct));
  } catch {
    throw new SealError();
  }
  return JSON.parse(new TextDecoder().decode(plain)) as Track[];
}
