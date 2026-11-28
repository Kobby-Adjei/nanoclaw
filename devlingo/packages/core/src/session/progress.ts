/**
 * Path progression.
 *
 * Nodes unlock strictly in order. That rigidity is the point: a path where
 * everything is tappable is a menu, and a menu puts the burden of sequencing
 * onto the learner, who by definition does not yet know the right sequence.
 */

import type { ContentIndex, PathNode, Track, Unit } from '../types/content.js';
import type { NodeProgress, UserState } from '../types/user.js';

export type NodeStatus =
  /** Not reachable yet. */
  | 'locked'
  /** The next thing to do. Exactly one node per track has this. */
  | 'active'
  /** Done at least once; still replayable for practice. */
  | 'complete';

export function nodeProgressOf(user: UserState, nodeId: string): NodeProgress {
  return (
    user.nodes[nodeId] ?? {
      nodeId,
      completions: 0,
      complete: false,
      bestAccuracy: 0,
    }
  );
}

/** The first node in the track that has not been completed. */
export function activeNodeId(
  user: UserState,
  index: ContentIndex,
  trackId: string,
): string | null {
  const order = index.nodeOrderByTrack.get(trackId) ?? [];
  for (const nodeId of order) {
    if (!nodeProgressOf(user, nodeId).complete) return nodeId;
  }
  return null;
}

export function nodeStatus(
  user: UserState,
  index: ContentIndex,
  trackId: string,
  nodeId: string,
): NodeStatus {
  if (nodeProgressOf(user, nodeId).complete) return 'complete';
  return activeNodeId(user, index, trackId) === nodeId ? 'active' : 'locked';
}

export interface UnitStatus {
  unit: Unit;
  /** Nodes completed within this unit. */
  completed: number;
  total: number;
  /** True when every node in the unit is done. */
  finished: boolean;
  /** True when at least one node is reachable. */
  unlocked: boolean;
}

export function unitStatus(
  user: UserState,
  index: ContentIndex,
  trackId: string,
  unit: Unit,
): UnitStatus {
  const completed = unit.nodes.filter((n) => nodeProgressOf(user, n.id).complete).length;
  const active = activeNodeId(user, index, trackId);
  const unlocked =
    completed > 0 || (active !== null && unit.nodes.some((n) => n.id === active));
  return {
    unit,
    completed,
    total: unit.nodes.length,
    finished: completed === unit.nodes.length,
    unlocked,
  };
}

export interface TrackProgress {
  completedNodes: number;
  totalNodes: number;
  /** 0-1. */
  fraction: number;
  /** Index of the unit the learner is currently in, 0-based. */
  currentUnitIndex: number;
}

export function trackProgress(
  user: UserState,
  index: ContentIndex,
  trackId: string,
): TrackProgress {
  const track = index.trackById.get(trackId);
  if (!track) {
    return { completedNodes: 0, totalNodes: 0, fraction: 0, currentUnitIndex: 0 };
  }
  const order = index.nodeOrderByTrack.get(trackId) ?? [];
  const completedNodes = order.filter((id) => nodeProgressOf(user, id).complete).length;
  const active = activeNodeId(user, index, trackId);
  const currentUnitIndex =
    active === null
      ? Math.max(0, track.units.length - 1)
      : Math.max(
          0,
          track.units.findIndex((u) => u.nodes.some((n) => n.id === active)),
        );
  return {
    completedNodes,
    totalNodes: order.length,
    fraction: order.length === 0 ? 0 : completedNodes / order.length,
    currentUnitIndex,
  };
}

/** Record a completed node, keeping the best accuracy seen. */
export function completeNode(
  user: UserState,
  nodeId: string,
  accuracy: number,
  now: Date,
): NodeProgress {
  const previous = nodeProgressOf(user, nodeId);
  return {
    nodeId,
    completions: previous.completions + 1,
    complete: true,
    bestAccuracy: Math.max(previous.bestAccuracy, accuracy),
    lastCompletedAt: now.toISOString(),
  };
}

/** How many exercises a node serves in one run. */
export function nodeSessionLength(node: PathNode): number {
  if (node.kind !== 'lesson') return 0;
  return node.lesson.sessionLength ?? Math.min(node.lesson.exercises.length, 8);
}

/** Total exercise count across a track, for the course overview. */
export function trackExerciseCount(track: Track): number {
  let count = 0;
  for (const unit of track.units) {
    for (const node of unit.nodes) {
      if (node.kind === 'lesson') count += node.lesson.exercises.length;
    }
  }
  return count;
}
