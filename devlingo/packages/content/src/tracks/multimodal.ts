import type { Track } from '@devlingo/core';
import { chest, lesson, opts, practice, trophy, unit } from '../builders.js';

/**
 * Multimodal AI: models that see, hear and speak as well as read.
 * (Placeholder: the full course is being written.)
 */
export const multimodalTrack: Track = {
  id: 'multimodal',
  title: 'Multimodal AI',
  subtitle: 'Models that see, hear and speak',
  icon: '👁️',
  color: 'teal',
  concepts: [{ id: 'mm.tokens', name: 'Everything becomes tokens' }],
  units: [
    unit({
      id: 'mm.u1', index: 1, title: 'Seeing and hearing as numbers', description: 'Pixels, patches and sound', color: 'teal',
      nodes: [
        lesson('mm.u1.l1', 'Images are numbers', [1, 2, 3, 4].map((i) => ({
          id: `mm.u1.l1.e${i}`, kind: 'choice' as const, conceptIds: ['mm.tokens'], difficulty: 'intro' as const,
          prompt: 'A colour photo is stored as…', options: opts('A grid of numbers per colour channel', 'A sentence describing it'), correctOptionId: 'a',
          explanation: 'Every pixel holds red, green and blue intensities, so an image is a 3-D grid of numbers a model can read.',
        }))),
        chest('mm.u1.c1'), practice('mm.u1.p1'), trophy('mm.u1.t', 'Placeholder'),
      ],
    }),
  ],
};
