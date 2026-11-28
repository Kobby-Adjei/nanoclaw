/**
 * Icon set. Filled and chunky with a lighter highlight, to match the type
 * weight. Each icon has a natural brand colour that can be overridden.
 */

import type { CSSProperties, ReactElement } from 'react';

export type IconName =
  | 'flame' | 'heart' | 'bolt' | 'target' | 'clock' | 'star' | 'lock' | 'check' | 'x'
  | 'crown' | 'chest' | 'chestOpen' | 'trophy' | 'dumbbell' | 'book' | 'home' | 'shield'
  | 'quest' | 'user' | 'bulb' | 'gear' | 'sparkle' | 'play' | 'flag' | 'snow' | 'infinity'
  | 'blueprint' | 'terminal' | 'chevron' | 'download' | 'upload' | 'volume' | 'mute' | 'gem';

const DEFAULT_COLOR: Partial<Record<IconName, string>> = {
  flame: 'var(--orange)', heart: 'var(--red)', bolt: 'var(--yellow)', target: 'var(--red)',
  clock: 'var(--blue)', star: 'var(--yellow)', crown: 'var(--yellow)', trophy: 'var(--yellow)',
  chest: '#c47a2c', chestOpen: '#c47a2c', bulb: 'var(--yellow)', snow: 'var(--blue)',
  infinity: 'var(--blue)', gem: 'var(--blue)', sparkle: 'var(--yellow)',
};

const HL = 'rgba(255,255,255,0.45)';

function paths(name: IconName, c: string): ReactElement {
  switch (name) {
    case 'flame':
      return (<>
        <path fill={c} d="M12 1.5c.6 3.4-1 5.3-2.7 7.3C7.6 10.8 6 12.7 6 15.5a6 6 0 0 0 12 0c0-2.4-1-4.3-2.3-5.6-.2 1.7-1 2.8-2.2 3.2.7-3.6-.5-8.4-1.5-11.6Z" />
        <path fill="#ffc800" d="M12 22a3.6 3.6 0 0 1-3.6-3.6c0-1.9 1.4-3.1 2.4-4.4.4 1.2 1.2 1.9 2 2.1-.1-1.1.1-2.2.6-3.1 1 1.2 2.2 2.8 2.2 5.2A3.6 3.6 0 0 1 12 22Z" />
      </>);
    case 'heart':
      return (<>
        <path fill={c} d="M12 21.2 3.9 13.4A5.3 5.3 0 0 1 12 6.6a5.3 5.3 0 0 1 8.1 6.8L12 21.2Z" />
        <path fill={HL} d="M7.3 6.8c-1.5.2-2.8 1.4-3 3 .9-1 2-1.6 3.4-1.7l-.4-1.3Z" />
      </>);
    case 'bolt':
      return (<>
        <path fill={c} d="M13.6 1.8 4.5 13.5h6.2l-1.4 8.7 9.2-11.8h-6.3l1.4-8.6Z" />
        <path fill={HL} d="M12.5 4.6 7.4 11.2h2.3l2.8-6.6Z" />
      </>);
    case 'target':
      return (<>
        <circle cx="12" cy="12" r="10" fill={c} />
        <circle cx="12" cy="12" r="6.6" fill="#fff" />
        <circle cx="12" cy="12" r="3.4" fill={c} />
      </>);
    case 'clock':
      return (<>
        <circle cx="12" cy="12" r="10" fill={c} />
        <path stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" d="M12 6.8V12l3.4 2.2" />
      </>);
    case 'star':
      return (<>
        <path fill={c} d="m12 2 2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17l-6 3.3 1.3-6.7-5-4.6 6.8-.8L12 2Z" />
        <path fill={HL} d="m12 5.3-1.6 3.6-3.6.4 2.4 2.1 3-6.1Z" />
      </>);
    case 'lock':
      return (<>
        <path fill="none" stroke={c} strokeWidth="2.8" d="M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5" />
        <rect x="4.5" y="10" width="15" height="11.5" rx="3" fill={c} />
        <circle cx="12" cy="15.5" r="1.8" fill="rgba(0,0,0,0.18)" />
      </>);
    case 'check':
      return <path fill="none" stroke={c} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.5 4.8 4.8L19.5 7" />;
    case 'x':
      return <path fill="none" stroke={c} strokeWidth="3.2" strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />;
    case 'crown':
      return (<>
        <path fill={c} d="M2.5 7.5 7 11l5-7 5 7 4.5-3.5-2 12h-15l-2-12Z" />
        <rect x="4.5" y="19" width="15" height="2.5" rx="1.2" fill="var(--yellow-shadow)" />
      </>);
    case 'chest':
      return (<>
        <path fill={c} d="M3 10.5h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Z" />
        <path fill="#e3963f" d="M5 3.5h14a2 2 0 0 1 2 2v5H3v-5a2 2 0 0 1 2-2Z" />
        <rect x="3" y="9.5" width="18" height="2.4" fill="#8b4f17" />
        <rect x="10" y="8.5" width="4" height="5.5" rx="1" fill="#ffc800" />
      </>);
    case 'chestOpen':
      return (<>
        <path fill={c} d="M3 12h18v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V12Z" />
        <path fill="#e3963f" d="m4 3 15.5 1.6a1.8 1.8 0 0 1 1.6 2L20.7 9 3.4 7.2l.2-2.6A1.8 1.8 0 0 1 4 3Z" />
        <ellipse cx="12" cy="12" rx="8" ry="2" fill="#ffc800" />
        <rect x="3" y="11.5" width="18" height="2" fill="#8b4f17" />
      </>);
    case 'trophy':
      return (<>
        <path fill={c} d="M6 2.5h12v6.5a6 6 0 0 1-12 0V2.5Z" />
        <path fill="none" stroke={c} strokeWidth="2.2" d="M6 5H3.5v1.5A3.5 3.5 0 0 0 7 10M18 5h2.5v1.5A3.5 3.5 0 0 1 17 10" />
        <rect x="10.5" y="14" width="3" height="4" fill="var(--yellow-shadow)" />
        <rect x="7" y="18" width="10" height="3.5" rx="1.2" fill={c} />
        <path fill={HL} d="M8.5 4.5h2v5a2 2 0 0 1-2-2v-3Z" />
      </>);
    case 'dumbbell':
      return (<>
        <rect x="1.5" y="9" width="3" height="6" rx="1.2" fill={c} />
        <rect x="4.5" y="6" width="4" height="12" rx="1.5" fill={c} />
        <rect x="8.5" y="10.6" width="7" height="2.8" fill={c} />
        <rect x="15.5" y="6" width="4" height="12" rx="1.5" fill={c} />
        <rect x="19.5" y="9" width="3" height="6" rx="1.2" fill={c} />
      </>);
    case 'book':
      return (<>
        <path fill={c} d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16.5H6.5A2.5 2.5 0 0 0 4 21V4.5Z" />
        <path fill="rgba(0,0,0,0.18)" d="M4 21a2.5 2.5 0 0 1 2.5-2.5H20V22H6.5A2.5 2.5 0 0 1 4 21Z" />
        <rect x="8" y="6" width="8" height="2" rx="1" fill={HL} />
      </>);
    case 'home':
      return (<>
        <path fill={c} d="M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H4.5A1.5 1.5 0 0 1 3 20v-9.5Z" />
      </>);
    case 'shield':
      return (<>
        <path fill={c} d="M12 2 4 5v6.5c0 5 3.4 8.8 8 10.5 4.6-1.7 8-5.5 8-10.5V5l-8-3Z" />
        <path fill={HL} d="M12 4.5 6.5 6.6v4.8c0 1.4.3 2.7.9 3.9L12 4.5Z" />
      </>);
    case 'quest':
      return (<>
        <rect x="4" y="2.5" width="16" height="19" rx="3" fill={c} />
        <path fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="m7.5 8.5 1.6 1.6 3-3M7.5 15l1.6 1.6 3-3M14.5 9h2.5M14.5 15.5h2.5" />
      </>);
    case 'user':
      return (<>
        <circle cx="12" cy="8" r="4.5" fill={c} />
        <path fill={c} d="M3.5 21a8.5 8.5 0 0 1 17 0v.5h-17V21Z" />
      </>);
    case 'bulb':
      return (<>
        <path fill={c} d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z" />
        <rect x="8.5" y="18" width="7" height="2" rx="1" fill="var(--text-faint)" />
        <rect x="9.5" y="20.5" width="5" height="1.8" rx="0.9" fill="var(--text-faint)" />
        <path fill={HL} d="M9 5.5a4.2 4.2 0 0 0-1.5 3.2h1.8A2.6 2.6 0 0 1 10.6 6L9 5.5Z" />
      </>);
    case 'gear':
      return (<>
        <path fill={c} d="m19.4 13.5.1-1.5-.1-1.5 2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5a7.6 7.6 0 0 0-2.6 1.5l-2.4-1-2 3.4 2 1.6-.1 1.5.1 1.5-2 1.6 2 3.4 2.4-1c.8.7 1.7 1.2 2.6 1.5l.4 2.5h4l.4-2.5c1-.3 1.8-.8 2.6-1.5l2.4 1 2-3.4-2-1.6Z" />
        <circle cx="12" cy="12" r="3.2" fill="var(--bg)" />
      </>);
    case 'sparkle':
      return <path fill={c} d="M12 1.5c.7 4.6 2.4 7.3 7.5 8.3v.4c-5.1 1-6.8 3.7-7.5 8.3h-.4c-.7-4.6-2.4-7.3-7.5-8.3v-.4c5.1-1 6.8-3.7 7.5-8.3h.4Zm7 13c.3 2 1 3.1 3 3.6v.2c-2 .5-2.7 1.6-3 3.6h-.2c-.3-2-1-3.1-3-3.6v-.2c2-.5 2.7-1.6 3-3.6h.2Z" />;
    case 'play':
      return <path fill={c} d="M7 4.2v15.6a1 1 0 0 0 1.5.9l12.2-7.8a1 1 0 0 0 0-1.8L8.5 3.3A1 1 0 0 0 7 4.2Z" />;
    case 'flag':
      return (<>
        <rect x="4" y="2" width="2.4" height="20" rx="1.2" fill={c} />
        <path fill={c} d="M6.4 3.5h12.4l-2.6 4.5 2.6 4.5H6.4v-9Z" />
      </>);
    case 'snow':
      return <path fill="none" stroke={c} strokeWidth="2.4" strokeLinecap="round" d="M12 2.5v19M3.8 7.3l16.4 9.4M3.8 16.7l16.4-9.4M9.5 4l2.5 2.5L14.5 4M9.5 20l2.5-2.5 2.5 2.5" />;
    case 'infinity':
      return <path fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" d="M12 12c-2-2.8-3.6-4.2-5.5-4.2a4.2 4.2 0 0 0 0 8.4c1.9 0 3.5-1.4 5.5-4.2Zm0 0c2 2.8 3.6 4.2 5.5 4.2a4.2 4.2 0 0 0 0-8.4c-1.9 0-3.5 1.4-5.5 4.2Z" />;
    case 'blueprint':
      return (<>
        <rect x="2.5" y="3.5" width="19" height="17" rx="2.5" fill={c} />
        <path fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" d="M6 8h5v4H6zM13 8h5M13 11h3M6 16h12" />
      </>);
    case 'terminal':
      return (<>
        <rect x="2" y="3.5" width="20" height="17" rx="3" fill={c} />
        <path fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="m6.5 9 3 3-3 3M12 15.5h5" />
      </>);
    case 'chevron':
      return <path fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" d="m9 5 7 7-7 7" />;
    case 'download':
      return <path fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" d="M12 3.5v11m0 0-4.5-4.5M12 14.5l4.5-4.5M4 17.5v1.5A1.5 1.5 0 0 0 5.5 20.5h13A1.5 1.5 0 0 0 20 19v-1.5" />;
    case 'upload':
      return <path fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M4 17.5v1.5A1.5 1.5 0 0 0 5.5 20.5h13A1.5 1.5 0 0 0 20 19v-1.5" />;
    case 'volume':
      return (<>
        <path fill={c} d="M3 9.5h4l5-4.5v14l-5-4.5H3v-5Z" />
        <path fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
      </>);
    case 'mute':
      return (<>
        <path fill={c} d="M3 9.5h4l5-4.5v14l-5-4.5H3v-5Z" />
        <path fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" d="m15.5 9.5 5 5m0-5-5 5" />
      </>);
    case 'gem':
      return (<>
        <path fill={c} d="M6 3h12l4 6-10 12L2 9l4-6Z" />
        <path fill={HL} d="M6 3h6L8 9H2l4-6Z" />
      </>);
  }
}

export function Icon({
  name,
  size = 24,
  color,
  style,
  title,
}: {
  name: IconName;
  size?: number;
  color?: string;
  style?: CSSProperties;
  title?: string;
}): ReactElement {
  const c = color ?? DEFAULT_COLOR[name] ?? 'currentColor';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={{ flex: 'none', display: 'block', ...style }}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {paths(name, c)}
    </svg>
  );
}
