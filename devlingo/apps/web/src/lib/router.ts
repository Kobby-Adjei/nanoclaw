/**
 * A tiny hash router. Hash routing keeps the static build host-agnostic (no
 * rewrite rules needed) and gives the back button and deep links for free.
 */

import { useEffect, useState } from 'react';

export type Route =
  | { name: 'learn' }
  | { name: 'lesson'; nodeId: string }
  | { name: 'review' }
  | { name: 'complete' }
  | { name: 'leagues' }
  | { name: 'quests' }
  | { name: 'profile' }
  | { name: 'welcome' };

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/';
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  switch (parts[0]) {
    case undefined:
    case 'learn':
      return { name: 'learn' };
    case 'lesson':
      return parts[1] ? { name: 'lesson', nodeId: parts[1] } : { name: 'learn' };
    case 'review':
    case 'complete':
    case 'leagues':
    case 'quests':
    case 'profile':
    case 'welcome':
      return { name: parts[0] };
    default:
      return { name: 'learn' };
  }
}

export function routeToHash(route: Route): string {
  return route.name === 'lesson' ? `#/lesson/${encodeURIComponent(route.nodeId)}` : `#/${route.name}`;
}

export function navigate(route: Route, opts: { replace?: boolean } = {}): void {
  const hash = routeToHash(route);
  if (opts.replace) window.history.replaceState(null, '', hash);
  else window.history.pushState(null, '', hash);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onChange);
    window.addEventListener('popstate', onChange);
    return () => {
      window.removeEventListener('hashchange', onChange);
      window.removeEventListener('popstate', onChange);
    };
  }, []);
  return route;
}
