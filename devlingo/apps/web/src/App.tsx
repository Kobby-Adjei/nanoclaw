import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { TRACKS, registerTracks } from '@devlingo/content';
import type { Track } from '@devlingo/core';
import { AppStateProvider, useApp } from './state/AppState';
import { navigate, useRoute } from './lib/router';
import { Shell } from './components/screens/Shell';
import { PathView } from './components/path/PathView';
import { LessonPlayer } from './components/lesson/LessonPlayer';
import { LessonComplete } from './components/screens/LessonComplete';
import { Leagues } from './components/screens/Leagues';
import { Quests } from './components/screens/Quests';
import { Profile } from './components/screens/Profile';
import { Welcome } from './components/screens/Welcome';
import { Mascot } from './components/ui/Mascot';
import { Unlock } from './components/screens/Unlock';
import { hasSealedCourses, openWithSavedKey, prefersPublicOnly } from './lib/vault';

function Splash() {
  return (
    <div style={{ height: '100%', display: 'grid', placeItems: 'center', background: 'linear-gradient(155deg, var(--brand), var(--brand-2))' }}>
      <div className="stack center" style={{ gap: 16, alignItems: 'center', color: '#fff' }}>
        <Mascot mood="happy" size={120} />
        <h1 style={{ color: '#fff', letterSpacing: -0.5, fontSize: 44 }}>devlingo</h1>
      </div>
    </div>
  );
}

function Routes() {
  const route = useRoute();
  const { user, isNew, leagueResult } = useApp();
  const [onboarded, setOnboarded] = useState(!isNew);

  // First run goes to onboarding; nothing else is meaningful before a course is picked.
  useEffect(() => {
    if (!onboarded && route.name !== 'welcome') navigate({ name: 'welcome' }, { replace: true });
  }, [onboarded, route.name]);

  // A finished week is announced on the Leagues tab.
  useEffect(() => {
    if (leagueResult && route.name === 'learn') navigate({ name: 'leagues' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leagueResult]);

  // Reset scroll between screens, as a native app would.
  // Braces matter: newer browsers return a Promise from scrollTo, and an effect
  // that implicitly returns one makes React call it as a cleanup and crash.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.name]);

  const track = TRACKS.find((t) => t.id === user.activeTrackId) ?? TRACKS[0]!;

  return (
    <motion.div
      key={route.name === 'lesson' ? `lesson:${route.nodeId}` : route.name}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      // A definite height, like #root's: children use min-height: 100%, which
      // only resolves against a parent with a definite height.
      style={{ height: '100%' }}
    >
      {screen(route, track, () => setOnboarded(true))}
    </motion.div>
  );
}

function screen(route: ReturnType<typeof useRoute>, track: (typeof TRACKS)[number], onDone: () => void) {
  switch (route.name) {
    case 'welcome':
      return <Welcome onDone={onDone} />;
    case 'lesson':
      return <LessonPlayer key={route.nodeId} source={{ kind: 'node', nodeId: route.nodeId }} />;
    case 'review':
      return <LessonPlayer key="review" source={{ kind: 'review' }} />;
    case 'complete':
      return <LessonComplete />;
    case 'leagues':
      return <Shell route="leagues"><Leagues /></Shell>;
    case 'quests':
      return <Shell route="quests"><Quests /></Shell>;
    case 'profile':
      return <Shell route="profile"><Profile /></Shell>;
    case 'learn':
      return (
        <Shell route="learn">
          <div className="page"><PathView track={track} /></div>
        </Shell>
      );
  }
}

/**
 * Opens the private project courses before anything reads TRACKS: with a key
 * this device remembered, or by asking for the passphrase.
 */
function CourseGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'checking' | 'locked' | 'open'>(() => (prefersPublicOnly() ? 'open' : 'checking'));

  useEffect(() => {
    if (state !== 'checking') return;
    let cancelled = false;
    void (async () => {
      // A build without private courses has nothing to unlock.
      if (!(await hasSealedCourses())) return !cancelled && setState('open');
      const tracks = await openWithSavedKey();
      if (cancelled) return;
      if (tracks) registerTracks(tracks);
      setState(tracks ? 'open' : 'locked');
    })();
    return () => {
      cancelled = true;
    };
  }, [state]);

  if (state === 'checking') return <Splash />;
  if (state === 'locked') {
    return (
      <Unlock
        onOpen={(tracks: Track[]) => {
          registerTracks(tracks);
          setState('open');
        }}
        onSkip={() => setState('open')}
      />
    );
  }
  return <>{children}</>;
}

export function App() {
  return (
    <CourseGate>
      <AppStateProvider fallback={<Splash />}>
        <Routes />
      </AppStateProvider>
    </CourseGate>
  );
}
