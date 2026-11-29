/// <reference types="vite/client" />
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Track } from '@devlingo/core';
import { pythonTrack } from '../src/index.js';
import {
  SEAL_ITERATIONS,
  SealError,
  deriveSealKey,
  generatePassphrase,
  openSealed,
  sealTracks,
  type SealedBundle,
} from '../src/sealed.js';

const BUNDLE = fileURLToPath(new URL('../../../apps/web/src/sealed-courses.json', import.meta.url));
const SECRET = fileURLToPath(new URL('../../../private-courses/.passphrase', import.meta.url));

describe('sealing', () => {
  it('round-trips tracks, and refuses a wrong passphrase', async () => {
    const pass = generatePassphrase();
    expect(pass).toMatch(/^([a-z2-9]{5}-){4}[a-z2-9]{5}$/);
    const bundle = await sealTracks([pythonTrack], pass);
    expect(bundle.ct).not.toContain(btoa('Python'));

    // Phone keyboards capitalise, add spaces and turn hyphens into dashes; none of it should matter.
    const typed = ` ${pass.toUpperCase().replace(/-/g, ' – ')} `;
    const spaced = pass.replace(/-/g, ' ');
    expect(await openSealed(bundle, await deriveSealKey(spaced, bundle))).toHaveLength(1);
    const opened = await openSealed(bundle, await deriveSealKey(typed, bundle));
    expect(opened).toEqual(JSON.parse(JSON.stringify([pythonTrack])));

    await expect(openSealed(bundle, await deriveSealKey(generatePassphrase(), bundle))).rejects.toBeInstanceOf(SealError);
  });

  it('detects tampering', async () => {
    const pass = generatePassphrase();
    const bundle = await sealTracks([pythonTrack], pass);
    const bytes = atob(bundle.ct);
    const flipped = String.fromCharCode(bytes.charCodeAt(0) ^ 1) + bytes.slice(1);
    const bad = { ...bundle, ct: btoa(flipped) };
    await expect(openSealed(bad, await deriveSealKey(pass, bad))).rejects.toBeInstanceOf(SealError);
  });
});

// `{"v":0}` is the placeholder for a build without private courses.
const sealed = existsSync(BUNDLE) && (JSON.parse(readFileSync(BUNDLE, 'utf8')) as { v: number }).v !== 0;

describe.runIf(sealed)('the committed sealed courses', () => {
  // describe bodies run even when skipped, so read lazily.
  const load = () => JSON.parse(readFileSync(BUNDLE, 'utf8')) as SealedBundle;

  it('use the full key-stretching cost and fresh randomness sizes', () => {
    const bundle = load();
    expect(bundle.v).toBe(1);
    expect(bundle.iterations).toBeGreaterThanOrEqual(SEAL_ITERATIONS);
    expect(atob(bundle.salt)).toHaveLength(16);
    expect(atob(bundle.iv)).toHaveLength(12);
    expect(Object.keys(bundle).sort()).toEqual(['ct', 'iterations', 'iv', 'kdf', 'salt', 'v']);
  });

  // Only where the plaintext and passphrase exist, i.e. the author's machine.
  const modules = import.meta.glob<{ track: Track }>('../../../private-courses/*.course.ts');
  it.runIf(existsSync(SECRET) && Object.keys(modules).length > 0 && !process.env.COURSE)(
    'are up to date with private-courses/ (run scripts/seal-courses.ts if not)',
    async () => {
      const tracks: Track[] = [];
      for (const path of Object.keys(modules).sort()) tracks.push((await modules[path]!()).track);
      const bundle = load();
      const key = await deriveSealKey(readFileSync(SECRET, 'utf8'), bundle);
      expect(await openSealed(bundle, key)).toEqual(JSON.parse(JSON.stringify(tracks)));
    },
  );
});
