/**
 * Curriculum structure.
 *
 * Track > Unit > PathNode > Lesson > Exercise
 *
 * The path is the winding trail of bubbles the learner walks down. A unit is a
 * coloured band of that path with its own header. Nodes unlock strictly in
 * order, which is what makes the trail feel like a trail rather than a menu.
 */

import type { ConceptId, Exercise } from './exercise.js';

/** Visual theme per unit. Keys map to CSS custom properties in the client. */
export type UnitColor =
  | 'green'
  | 'blue'
  | 'purple'
  | 'red'
  | 'orange'
  | 'teal'
  | 'pink'
  | 'indigo';

export interface Concept {
  id: ConceptId;
  /** Short human label, shown in the strength/stats view. */
  name: string;
  /** Concepts that should be understood first. Used to order new material. */
  prerequisites?: ConceptId[];
}

export interface Lesson {
  id: string;
  title: string;
  /**
   * The questions, in teaching order: each is answerable from the intro plus
   * the ones before it. A first play serves them in this order; replays
   * shuffle and sample, so they test recall instead of sequence.
   */
  exercises: Exercise[];
  /**
   * "Key ideas" shown before the first question: the 2-4 facts the lesson's
   * questions rely on, so the learner is taught before being tested.
   */
  intro?: { points: string[] };
  /**
   * How many exercises a single run of this lesson serves.
   * Duolingo lessons are short on purpose; the default keeps sessions ~2 min.
   */
  sessionLength?: number;
}

/** A node on the winding path. */
export type PathNode =
  /** A normal lesson bubble. */
  | { kind: 'lesson'; id: string; lesson: Lesson }
  /** Pulls whatever is due from spaced repetition within this unit. */
  | { kind: 'practice'; id: string; title: string }
  /** A reward tap. No exercises, just XP and a satisfying animation. */
  | { kind: 'chest'; id: string; xp: number }
  /** End-of-unit marker. Completing it unlocks the next unit. */
  | { kind: 'trophy'; id: string; title: string };

export interface Unit {
  id: string;
  /** 1-indexed position within the track, shown as "UNIT 3". */
  index: number;
  title: string;
  /** One-line description shown in the unit header band. */
  description: string;
  color: UnitColor;
  nodes: PathNode[];
}

export interface Track {
  id: string;
  title: string;
  subtitle: string;
  /** Emoji or short glyph used as the course icon. */
  icon: string;
  color: UnitColor;
  concepts: Concept[];
  units: Unit[];
}

/** Flattened lookup built once at startup so the UI never walks the tree. */
export interface ContentIndex {
  tracks: Track[];
  trackById: Map<string, Track>;
  unitById: Map<string, Unit>;
  nodeById: Map<string, PathNode>;
  lessonById: Map<string, Lesson>;
  exerciseById: Map<string, Exercise>;
  conceptById: Map<ConceptId, Concept>;
  /** Which track a given unit/node/lesson belongs to. */
  trackIdOf: Map<string, string>;
  /** Ordered node ids per track, which defines unlock order. */
  nodeOrderByTrack: Map<string, string[]>;
}

export function buildContentIndex(tracks: Track[]): ContentIndex {
  const index: ContentIndex = {
    tracks,
    trackById: new Map(),
    unitById: new Map(),
    nodeById: new Map(),
    lessonById: new Map(),
    exerciseById: new Map(),
    conceptById: new Map(),
    trackIdOf: new Map(),
    nodeOrderByTrack: new Map(),
  };

  for (const track of tracks) {
    index.trackById.set(track.id, track);
    for (const concept of track.concepts) index.conceptById.set(concept.id, concept);

    const order: string[] = [];
    for (const unit of track.units) {
      index.unitById.set(unit.id, unit);
      index.trackIdOf.set(unit.id, track.id);
      for (const node of unit.nodes) {
        index.nodeById.set(node.id, node);
        index.trackIdOf.set(node.id, track.id);
        order.push(node.id);
        if (node.kind === 'lesson') {
          index.lessonById.set(node.lesson.id, node.lesson);
          index.trackIdOf.set(node.lesson.id, track.id);
          for (const ex of node.lesson.exercises) index.exerciseById.set(ex.id, ex);
        }
      }
    }
    index.nodeOrderByTrack.set(track.id, order);
  }

  return index;
}

/** The unit a node lives in, or undefined if the node id is unknown. */
export function unitOfNode(index: ContentIndex, nodeId: string): Unit | undefined {
  const trackId = index.trackIdOf.get(nodeId);
  if (!trackId) return undefined;
  const track = index.trackById.get(trackId);
  return track?.units.find((u) => u.nodes.some((n) => n.id === nodeId));
}
