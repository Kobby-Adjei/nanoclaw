/**
 * Recover the editable private courses from the committed ciphertext.
 *
 *   DEVLINGO_PASSPHRASE='xxxxx-xxxxx-...' npx vite-node scripts/unseal-courses.ts
 *
 * Writes private-courses/<name>.course.ts for every sealed course (and the
 * passphrase file), so a fresh clone plus the passphrase is all it takes to
 * keep editing them. Refuses to overwrite existing course files.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deriveSealKey, openSealed, type SealedBundle } from '../packages/content/src/sealed.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIR = `${ROOT}private-courses`;
const SECRET = `${DIR}/.passphrase`;
const BUNDLE = `${ROOT}apps/web/src/sealed-courses.json`;

const passphrase = process.env.DEVLINGO_PASSPHRASE ?? (existsSync(SECRET) ? readFileSync(SECRET, 'utf8') : '');
if (!passphrase.trim()) throw new Error('Set DEVLINGO_PASSPHRASE (or create private-courses/.passphrase).');

const bundle = JSON.parse(readFileSync(BUNDLE, 'utf8')) as SealedBundle | { v: 0 };
if (bundle.v !== 1) throw new Error('This build has no sealed courses.');
const tracks = await openSealed(bundle, await deriveSealKey(passphrase, bundle));

mkdirSync(DIR, { recursive: true });
if (!existsSync(SECRET)) writeFileSync(SECRET, `${passphrase.trim()}\n`, { mode: 0o600 });
if (!existsSync(`${DIR}/tsconfig.json`)) {
  writeFileSync(
    `${DIR}/tsconfig.json`,
    `${JSON.stringify({ extends: '../tsconfig.base.json', compilerOptions: { noEmit: true, declaration: false, declarationMap: false, paths: { '@devlingo/core': ['../packages/core/src/index.ts'] } }, include: ['*.ts'] }, null, 2)}\n`,
  );
}
for (const t of tracks) {
  const file = `${DIR}/${t.id.replace(/^proj-/, '')}.course.ts`;
  if (existsSync(file)) {
    console.log(`skip ${file} (exists)`);
    continue;
  }
  writeFileSync(file, `import type { Track } from '@devlingo/core';\n\nexport const track: Track = ${JSON.stringify(t, null, 2)};\n`);
  console.log(`wrote ${file}`);
}
