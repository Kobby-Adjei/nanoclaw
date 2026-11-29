/**
 * @devlingo/content -- the curriculum.
 *
 * Pure data plus a lookup index. Kept separate from the engine so content can
 * ship on its own cadence, and so a content bug can never be an engine bug.
 */

import { buildContentIndex, type ContentIndex, type Track } from '@devlingo/core';
import { pythonTrack } from './tracks/python.js';
import { systemDesignTrack } from './tracks/system-design.js';
import { aiMlTrack } from './tracks/ai-ml.js';
import { multimodalTrack } from './tracks/multimodal.js';

export { pythonTrack, systemDesignTrack, aiMlTrack, multimodalTrack };

export * from './sealed.js';

/** Every course the app knows about. Grows at runtime when sealed courses are opened. */
export const TRACKS: Track[] = [pythonTrack, systemDesignTrack, aiMlTrack, multimodalTrack];

/** The courses that ship in the clear. */
export const PUBLIC_TRACK_IDS: readonly string[] = TRACKS.map((t) => t.id);

let cached: ContentIndex | null = null;

/**
 * Add courses at runtime (the decrypted private ones). Call before the app
 * renders: screens read TRACKS directly. Re-registering a course replaces it.
 */
export function registerTracks(tracks: Track[]): void {
  for (const t of tracks) {
    const at = TRACKS.findIndex((x) => x.id === t.id);
    if (at >= 0) TRACKS[at] = t;
    else TRACKS.push(t);
  }
  // Rebuild now rather than lazily, so every screen sees the same index.
  cached = buildContentIndex(TRACKS);
}

/** Built once and memoised; the index is read-only after construction. */
export function getContentIndex(): ContentIndex {
  cached ??= buildContentIndex(TRACKS);
  return cached;
}
