import { motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import {
  activeBoost,
  dailyGoalProgress,
  dueCount,
  effectiveStreak,
  goalMetToday,
  localDateKey,
  LEAGUE_META,
  standing,
  unclaimedQuests,
} from '@devlingo/core';
import { TRACKS } from '@devlingo/content';
import { useApp } from '../../state/AppState';
import { navigate, type Route } from '../../lib/router';
import { Icon, type IconName } from '../ui/Icon';
import { RollingNumber, Sheet } from '../ui/primitives';

const NAV: Array<{ route: Route['name']; label: string; icon: IconName }> = [
  { route: 'learn', label: 'Learn', icon: 'home' },
  { route: 'review', label: 'Practice', icon: 'dumbbell' },
  { route: 'leagues', label: 'Leagues', icon: 'shield' },
  { route: 'quests', label: 'Quests', icon: 'quest' },
  { route: 'profile', label: 'Profile', icon: 'user' },
];

export function Shell({ route, children }: { route: Route['name']; children: ReactNode }) {
  const { user, now } = useApp();
  const due = dueCount(user, now);
  const quests = unclaimedQuests(user.quests).length;
  const badge = (r: Route['name']) => (r === 'review' && due > 0 ? due : r === 'quests' && quests > 0 ? quests : 0);

  return (
    <div className="app">
      <TopBar />
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: 32, width: '100%', maxWidth: 1080, margin: '0 auto' }}>
        <main style={{ flex: 1, minWidth: 0, maxWidth: 'var(--max)' }}>{children}</main>
        <SideRail />
      </div>
      <nav className="bottomnav" aria-label="Main">
        <div className="page inner">
          {NAV.map((n) => {
            const active = route === n.route;
            const count = badge(n.route);
            return (
              <button
                key={n.route}
                type="button"
                className={`navbtn${active ? ' active' : ''}`}
                aria-label={n.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => navigate({ name: n.route } as Route)}
              >
                <motion.span whileTap={{ scale: 0.85 }} style={{ display: 'inline-flex' }}>
                  <Icon name={n.icon} size={30} color={active ? 'var(--brand)' : 'var(--text-faint)'} />
                </motion.span>
                {count > 0 && <span className="badge">{count > 99 ? '99+' : count}</span>}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function TopBar() {
  const { user, now, setTrack } = useApp();
  const [picker, setPicker] = useState(false);
  const today = localDateKey(now);
  const streak = effectiveStreak(user.streak, today);
  const lit = goalMetToday(user.streak, today);
  const track = TRACKS.find((t) => t.id === user.activeTrackId) ?? TRACKS[0]!;

  return (
    <header className="topbar">
      <div className="page inner">
        <button type="button" className="stat" onClick={() => setPicker(true)} aria-label={`Course: ${track.title}. Change course`}>
          <span style={{ fontSize: 26, lineHeight: 1 }}>{track.icon}</span>
          <Icon name="chevron" size={16} color="var(--text-faint)" style={{ transform: 'rotate(90deg)' }} />
        </button>
        <button type="button" className={`stat streak${lit ? '' : ' off'}`} onClick={() => navigate({ name: 'profile' })} aria-label={`${streak} day streak`}>
          <motion.span
            animate={lit ? { scale: [1, 1.12, 1], rotate: [0, -4, 4, 0] } : {}}
            transition={{ duration: 1.8, repeat: Infinity }}
            style={{ display: 'inline-flex', filter: lit ? undefined : 'grayscale(1) opacity(0.5)' }}
          >
            <Icon name="flame" size={28} />
          </motion.span>
          {streak}
        </button>
        <button type="button" className="stat xp" onClick={() => navigate({ name: 'leagues' })} aria-label={`${user.totalXp} total XP`}>
          <Icon name="bolt" size={26} />
          <RollingNumber value={user.totalXp} color="var(--gold-shadow)" />
        </button>
        <BoostBadge />
        <button type="button" className="stat hearts" onClick={() => navigate({ name: 'profile' })} aria-label={user.hearts.unlimited ? 'Unlimited hearts' : `${user.hearts.count} hearts`}>
          <Icon name="heart" size={28} />
          {user.hearts.unlimited ? <Icon name="infinity" size={22} /> : user.hearts.count}
        </button>
      </div>

      <Sheet open={picker} onClose={() => setPicker(false)} label="Choose a course">
        <h2 style={{ marginBottom: 16 }}>My courses</h2>
        <div className="stack" style={{ gap: 10 }}>
          {TRACKS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tile${t.id === user.activeTrackId ? ' selected' : ''}`}
              onClick={() => { setTrack(t.id); setPicker(false); navigate({ name: 'learn' }); }}
            >
              <span style={{ fontSize: 32 }}>{t.icon}</span>
              <span className="stack" style={{ gap: 2 }}>
                <span>{t.title}</span>
                <span className="muted" style={{ fontSize: 14, fontWeight: 700 }}>{t.subtitle}</span>
              </span>
            </button>
          ))}
        </div>
      </Sheet>
    </header>
  );
}

/** Desktop-only right rail, mirroring the streak/league/quest cards on wide screens. */
function SideRail() {
  const { user, now } = useApp();
  const goal = dailyGoalProgress(user.todayXp, user.dailyGoal);
  const place = standing(user.league.cohort);
  const meta = LEAGUE_META[user.league.tier];
  return (
    <aside className="siderail" aria-label="Your progress">
      <div className="card stack" style={{ gap: 10 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b>{meta.name} League</b>
          <button type="button" className="btn plain" style={{ minHeight: 0, padding: 0, fontSize: 13 }} onClick={() => navigate({ name: 'leagues' })}>View</button>
        </div>
        <div className="row" style={{ gap: 12 }}>
          <Icon name="shield" size={44} color={meta.color} />
          <span className="muted" style={{ fontSize: 15 }}>
            You're ranked <b style={{ color: 'var(--text)' }}>#{place.rank}</b>{place.zone === 'promotion' ? ', in the promotion zone' : place.xpToPromotion > 0 ? `. ${place.xpToPromotion} XP to promotion` : ''}
          </span>
        </div>
      </div>
      <div className="card stack" style={{ gap: 10 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b>Daily goal</b>
          <span className="muted" style={{ fontSize: 14 }}>{user.todayXp}/{user.dailyGoal} XP</span>
        </div>
        <div className="bar"><motion.div initial={false} animate={{ width: `${goal * 100}%` }} /></div>
      </div>
      <div className="card stack" style={{ gap: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b>Daily quests</b>
          <button type="button" className="btn plain" style={{ minHeight: 0, padding: 0, fontSize: 13 }} onClick={() => navigate({ name: 'quests' })}>View all</button>
        </div>
        {user.quests.map((q) => (
          <div key={q.id} className="stack" style={{ gap: 6 }}>
            <span style={{ fontSize: 14 }}>{q.description}</span>
            <div className="bar"><div style={{ width: `${(q.progress / q.target) * 100}%` }} /></div>
          </div>
        ))}
      </div>
      <p className="faint" style={{ fontSize: 12, padding: '0 4px' }}>Reviews due now: {dueCount(user, now)}</p>
    </aside>
  );
}

/** While an XP boost runs: the multiplier and a live countdown. */
function BoostBadge() {
  const { user } = useApp();
  const [now, setNow] = useState(() => new Date());
  const boost = activeBoost(user, now);
  useEffect(() => {
    if (!user.boost) return;
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, [user.boost]);
  if (!boost) return null;
  const left = Math.max(0, Math.round((new Date(boost.until).getTime() - now.getTime()) / 1000));
  return (
    <motion.span className="stat boost" initial={{ scale: 0 }} animate={{ scale: 1 }} aria-label={`XP boost times ${boost.multiplier}, ${Math.ceil(left / 60)} minutes left`}>
      <Icon name="bolt" size={20} color="var(--plum)" />×{boost.multiplier}
      <span style={{ fontWeight: 800, color: 'var(--text-muted)', fontSize: 13 }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
    </motion.span>
  );
}

