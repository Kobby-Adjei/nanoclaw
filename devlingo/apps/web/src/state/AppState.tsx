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
  claimQuestChest as coreClaimQuestChest,
  openChestNode as coreOpenChestNode,
  type ChestReward,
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
import { setVoiceEnabled } from '../lib/voice';
import { setHapticsEnabled } from '../lib/haptics';
import { syncCode, syncNow, turnOn as syncTurnOn } from '../lib/sync';

export interface PendingRewards {
  rewards: CommitRewards;
  /** User before the commit, so the complete screen can animate from old to new. */
  before: UserState;
  kind: SessionState['kind'];
  failed: boolean;
  /** The path node this session was for, if any. */
  nodeId: string | null;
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
  /** Claim a finished quest with the reward its chest rolled. */
  claimQuestChest(questId: string, reward: ChestReward): void;
  /** Open a path chest with the reward it rolled. */
  openChestNode(nodeId: string, reward: ChestReward): void;
  setTrack(trackId: string): void;
  repo: UserRepository;
  /** Start syncing with a sync code (new, or from another device), merging what's there. */
  startSync(code: string): Promise<void>;
  /** Sync right away (pull, merge, push). */
  syncNow(): Promise<void>;
}

/** When the learner last changed their progress on this device; decides which copy's preferences win a merge. */
const SAVED_AT = 'devlingo.savedAt';
function readSavedAt(): string {
  try {
    return localStorage.getItem(SAVED_AT) ?? '';
  } catch {
    return '';
  }
}

const Ctx = createContext<AppStateValue | null>(null);

export function useApp(): AppStateValue {
  const value = useContext(Ctx);
  if (!value) throw new Error('useApp must be used inside <AppStateProvider>');
  return value;
}

function applyTheme(user: UserState): void {
  setSoundEnabled(user.settings.sound);
  setVoiceEnabled(user.settings.voice !== false);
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
  const savedAt = useRef(readSavedAt());
  const markChanged = useCallback(() => {
    savedAt.current = new Date().toISOString();
    try {
      localStorage.setItem(SAVED_AT, savedAt.current);
    } catch {
      // Private mode.
    }
  }, []);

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
      markChanged();
      applyTheme(next);
      setUser(next);
      void repo?.save(next);
    },
    [repo, markChanged],
  );

  const commit = useCallback(
    (session: SessionState): PendingRewards => {
      const u = userRef.current!;
      const t = new Date();
      const { user: next, rewards } = coreCommit(u, session, getContentIndex(), t, createRng(t.getTime() >>> 0));
      const result: PendingRewards = { rewards, before: u, kind: session.kind, failed: session.status === 'failed', nodeId: session.nodeId };
      userRef.current = next;
      markChanged();
      setUser(next);
      setPending(result);
      void repo?.save(next);
      return result;
    },
    [repo, markChanged],
  );

  // ------------------------------------------------------------------
  // Cloud sync (only when this device has a sync code)
  // ------------------------------------------------------------------

  // What the cloud last agreed with, so adopting a merge doesn't trigger another sync.
  const syncedJson = useRef<string | null>(null);

  const adopt = useCallback(
    (merged: UserState) => {
      const json = JSON.stringify(merged);
      syncedJson.current = json;
      if (json === JSON.stringify(userRef.current)) return;
      userRef.current = merged;
      applyTheme(merged);
      setUser(merged);
      void repo?.save(merged);
    },
    [repo],
  );

  const runSync = useCallback(async () => {
    const u = userRef.current;
    if (!u || !syncCode()) return;
    try {
      adopt(await syncNow(u, savedAt.current));
    } catch {
      // Status is shown in Profile; local progress is untouched.
    }
  }, [adopt]);

  const startSync = useCallback(
    async (code: string) => {
      const u = userRef.current;
      if (!u) return;
      adopt(await syncTurnOn(code, u, savedAt.current));
    },
    [adopt],
  );

  // Sync once on launch, then a few seconds after each change, and when the app is put away.
  useEffect(() => {
    if (repo) void runSync();
  }, [repo, runSync]);

  useEffect(() => {
    if (!user || !syncCode() || JSON.stringify(user) === syncedJson.current) return;
    const t = window.setTimeout(() => void runSync(), 3000);
    return () => window.clearTimeout(t);
  }, [user, runSync]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden' && JSON.stringify(userRef.current) !== syncedJson.current) void runSync();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [runSync]);

  const value = useMemo<AppStateValue | null>(() => {
    if (!user || !repo) return null;
    return {
      user,
      now,
      isNew,
      repo,
      startSync,
      syncNow: runSync,
      leagueResult,
      dismissLeagueResult: () => setLeagueResult(null),
      pending,
      clearPending: () => setPending(null),
      update,
      commit,
      openChest: (nodeId, xp) => update((u) => coreOpenChest(u, nodeId, xp, new Date())),
      claimQuest: (questId) => update((u) => coreClaimQuest(u, questId, new Date())),
      claimQuestChest: (questId, reward) => update((u) => coreClaimQuestChest(u, questId, reward, new Date())),
      openChestNode: (nodeId, reward) => update((u) => coreOpenChestNode(u, nodeId, reward, new Date())),
      setTrack: (trackId) =>
        update((u) => ({
          ...u,
          activeTrackId: trackId,
          enrolledTrackIds: u.enrolledTrackIds.includes(trackId) ? u.enrolledTrackIds : [...u.enrolledTrackIds, trackId],
        })),
    };
  }, [user, repo, now, isNew, leagueResult, pending, update, commit, startSync, runSync]);

  if (!value) return <>{fallback}</>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Exposed for the settings screen. */
export { refillHearts };
