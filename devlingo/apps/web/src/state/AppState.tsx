/**
 * App state: the learner, plus every action that changes them.
 *
 * All game rules live in @devlingo/core; this layer only sequences them,
 * persists the result, and keeps a ticking clock for time-based state like
 * heart regeneration.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  claimQuest as coreClaimQuest,
  commitSession as coreCommit,
  createRng,
  openChest as coreOpenChest,
  refillHearts,
  refreshOnLoad,
  regenerateHearts,
  type CommitRewards,
  type SessionState,
  type UserState,
  type WeekRollover,
} from '@devlingo/core';
import { getContentIndex, TRACKS } from '@devlingo/content';
import { createBrowserStore, UserRepository } from '@devlingo/store';
import { setSoundEnabled } from '../lib/sound';
import { setHapticsEnabled } from '../lib/haptics';

export interface PendingRewards {
  rewards: CommitRewards;
  /** User before the commit, so the complete screen can animate from old to new. */
  before: UserState;
  kind: SessionState['kind'];
  failed: boolean;
}

interface AppStateValue {
  user: UserState;
  /** Ticks every 30s, and on focus, so timers stay live. */
  now: Date;
  isNew: boolean;
  leagueResult: WeekRollover['result'] | null;
  dismissLeagueResult(): void;
  pending: PendingRewards | null;
  clearPending(): void;
  update(fn: (u: UserState) => UserState): void;
  commit(session: SessionState): PendingRewards;
  openChest(nodeId: string, xp: number): void;
  claimQuest(questId: string): void;
  setTrack(trackId: string): void;
  repo: UserRepository;
}

const Ctx = createContext<AppStateValue | null>(null);

export function useApp(): AppStateValue {
  const value = useContext(Ctx);
  if (!value) throw new Error('useApp must be used inside <AppStateProvider>');
  return value;
}

function applyTheme(user: UserState): void {
  setSoundEnabled(user.settings.sound);
  setHapticsEnabled(user.settings.haptics);
}

export function AppStateProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [repo, setRepo] = useState<UserRepository | null>(null);
  const [user, setUser] = useState<UserState | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [leagueResult, setLeagueResult] = useState<WeekRollover['result'] | null>(null);
  const [pending, setPending] = useState<PendingRewards | null>(null);
  // Latest user for callbacks, so actions never act on a stale closure.
  const userRef = useRef<UserState | null>(null);
  userRef.current = user;

  // Load once.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const store = await createBrowserStore();
      const r = new UserRepository(store);
      const loaded = await r.load(new Date(), TRACKS[0]!.id);
      if (cancelled) return;
      applyTheme(loaded.user);
      setRepo(r);
      setUser(loaded.user);
      setIsNew(loaded.isNew);
      if (loaded.leagueResult) setLeagueResult(loaded.leagueResult);
      void r.save(loaded.user);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Clock: hearts regenerate, days roll over, rivals climb.
  useEffect(() => {
    const tick = () => {
      const t = new Date();
      setNow(t);
      const u = userRef.current;
      if (!u) return;
      const regen = regenerateHearts(u.hearts, t);
      if (regen.count !== u.hearts.count || regen.nextRegenAt !== u.hearts.nextRegenAt) {
        const next = { ...u, hearts: regen };
        setUser(next);
        void repo?.save(next);
      }
    };
    const id = window.setInterval(tick, 30_000);
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const u = userRef.current;
      if (!u) return;
      const refreshed = refreshOnLoad(u, new Date());
      setUser(refreshed.user);
      if (refreshed.leagueResult) setLeagueResult(refreshed.leagueResult);
      void repo?.save(refreshed.user);
      setNow(new Date());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [repo]);

  const update = useCallback(
    (fn: (u: UserState) => UserState) => {
      const u = userRef.current;
      if (!u) return;
      const next = fn(u);
      userRef.current = next;
      applyTheme(next);
      setUser(next);
      void repo?.save(next);
    },
    [repo],
  );

  const commit = useCallback(
    (session: SessionState): PendingRewards => {
      const u = userRef.current!;
      const t = new Date();
      const { user: next, rewards } = coreCommit(u, session, getContentIndex(), t, createRng(t.getTime() >>> 0));
      const result: PendingRewards = { rewards, before: u, kind: session.kind, failed: session.status === 'failed' };
      userRef.current = next;
      setUser(next);
      setPending(result);
      void repo?.save(next);
      return result;
    },
    [repo],
  );

  const value = useMemo<AppStateValue | null>(() => {
    if (!user || !repo) return null;
    return {
      user,
      now,
      isNew,
      repo,
      leagueResult,
      dismissLeagueResult: () => setLeagueResult(null),
      pending,
      clearPending: () => setPending(null),
      update,
      commit,
      openChest: (nodeId, xp) => update((u) => coreOpenChest(u, nodeId, xp, new Date())),
      claimQuest: (questId) => update((u) => coreClaimQuest(u, questId, new Date())),
      setTrack: (trackId) =>
        update((u) => ({
          ...u,
          activeTrackId: trackId,
          enrolledTrackIds: u.enrolledTrackIds.includes(trackId) ? u.enrolledTrackIds : [...u.enrolledTrackIds, trackId],
        })),
    };
  }, [user, repo, now, isNew, leagueResult, pending, update, commit]);

  if (!value) return <>{fallback}</>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Exposed for the settings screen. */
export { refillHearts };
