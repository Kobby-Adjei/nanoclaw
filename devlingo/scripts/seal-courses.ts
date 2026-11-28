/**
 * Encrypt the private courses for commit.
 *
 *   npx vite-node scripts/seal-courses.ts
 *
 * Reads every private-courses/<name>.course.ts (gitignored), seals them with
 * the passphrase in private-courses/.passphrase, and writes the ciphertext to
 * apps/web/src/sealed-courses.json -- the only form of these courses that is
 * ever committed or deployed. The first run generates the passphrase.
 *
 * Run `npm test` afterwards: it lints the plaintext courses and checks that
 * the committed ciphertext decrypts to exactly them.
 */

import { readdirSync, readFileSync, writeFileSync, existsSync, chmodSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Track } from '@devlingo/core';
import {
  SEAL_ITERATIONS,
  deriveSealKey,
  generatePassphrase,
  openSealed,
  sealTracks,
  type SealedBundle,
} from '../packages/content/src/sealed.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIR = `${ROOT}private-courses`;
const SECRET = `${DIR}/.passphrase`;
const OUT = `${ROOT}apps/web/src/sealed-courses.json`;

const files = readdirSync(DIR).filter((f) => f.endsWith('.course.ts')).sort();
if (files.length === 0) throw new Error(`No *.course.ts files in ${DIR}`);

const tracks: Track[] = [];
for (const f of files) {
  const mod = (await import(pathToFileURL(`${DIR}/${f}`).href)) as { track?: Track };
  if (!mod.track) throw new Error(`${f} must export \`track\``);
  tracks.push(mod.track);
}

let passphrase: string;
if (existsSync(SECRET)) {
  passphrase = readFileSync(SECRET, 'utf8').trim();
} else {
  passphrase = generatePassphrase();
  writeFileSync(SECRET, `${passphrase}\n`, { mode: 0o600 });
  console.log(`Generated a new passphrase in ${SECRET}`);
}
chmodSync(SECRET, 0o600);

// Keep the salt when the passphrase still opens the current bundle, so phones
// that remembered the key don't have to unlock again after an update.
let keepSalt: string | undefined;
const prev = existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as SealedBundle | { v: 0 }) : null;
if (prev?.v === 1) {
  try {
    await openSealed(prev, await deriveSealKey(passphrase, prev));
    if (prev.iterations === SEAL_ITERATIONS) keepSalt = prev.salt;
  } catch {
    console.log('Passphrase changed: devices will need to unlock again.');
  }
}

const bundle = await sealTracks(tracks, passphrase, keepSalt);
writeFileSync(OUT, `${JSON.stringify(bundle)}\n`);
const count = tracks.reduce((n, t) => n + t.units.flatMap((u) => u.nodes).filter((x) => x.kind === 'lesson').length, 0);
console.log(`Sealed ${tracks.map((t) => t.id).join(', ')} (${count} lessons) -> ${OUT} (${Math.round(bundle.ct.length / 1024)} KB)`);
