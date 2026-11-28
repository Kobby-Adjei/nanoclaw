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

export { pythonTrack, systemDesignTrack, aiMlTrack };

export const TRACKS: Track[] = [pythonTrack, systemDesignTrack, aiMlTrack];

let cached: ContentIndex | null = null;

/** Built once and memoised; the index is read-only after construction. */
export function getContentIndex(): ContentIndex {
  cached ??= buildContentIndex(TRACKS);
  return cached;
}
