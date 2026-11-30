/**
 * Hand-off between "lesson complete" and the path: which node the learner just
 * finished, so the path can play its catch-up (that node pops to done, then
 * the next one unlocks) instead of simply redrawing in the new state.
 */

let pending: { nodeId: string; at: number } | null = null;

export function markAdvance(nodeId: string): void {
  pending = { nodeId, at: Date.now() };
}

/** The node just finished, once; stale hand-offs (over a minute old) are ignored. */
export function takeAdvance(): string | null {
  const p = pending;
  pending = null;
  return p && Date.now() - p.at < 60_000 ? p.nodeId : null;
}
