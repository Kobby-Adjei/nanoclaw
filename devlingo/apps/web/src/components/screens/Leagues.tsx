import { motion } from 'framer-motion';
import { Fragment } from 'react';
import { addDaysToKey, daysBetweenKeys, DEMOTION_SLOTS, LEAGUE_META, LEAGUE_TIERS, localDateKey, PROMOTION_SLOTS, standing } from '@devlingo/core';
import { useApp } from '../../state/AppState';
import { Icon } from '../ui/Icon';
import { Sheet } from '../ui/primitives';

export function Leagues() {
  const { user, now, leagueResult, dismissLeagueResult } = useApp();
  const { cohort, tier, weekStart } = user.league;
  const place = standing(cohort);
  const meta = LEAGUE_META[tier];
  const tierIdx = LEAGUE_TIERS.indexOf(tier);
  const daysLeft = Math.max(0, daysBetweenKeys(localDateKey(now), addDaysToKey(weekStart, 7)));

  return (
    <div className="page" style={{ paddingBottom: 32 }}>
      <div className="row" style={{ justifyContent: 'center', gap: 10, padding: '24px 0 12px' }}>
        {LEAGUE_TIERS.map((t, i) => {
          const m = LEAGUE_META[t];
          const current = i === tierIdx;
          const reached = i <= tierIdx;
          return (
            <motion.div
              key={t}
              initial={false}
              animate={{ scale: current ? 1.25 : 1, opacity: reached ? 1 : 0.35 }}
              title={m.name}
              style={{ filter: reached ? undefined : 'grayscale(1)' }}
            >
              <Icon name={i < tierIdx ? 'shield' : current ? 'shield' : 'lock'} size={current ? 52 : 34} color={reached ? m.color : 'var(--locked-icon)'} />
            </motion.div>
          );
        })}
      </div>
      <div className="center stack" style={{ gap: 6, marginBottom: 18 }}>
        <h1>{meta.name} League</h1>
        <p className="muted">Top {PROMOTION_SLOTS} advance to the next league</p>
        <span className="pill" style={{ margin: '4px auto 0', color: 'var(--orange)' }}>
          <Icon name="clock" size={14} color="var(--orange)" /> {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
        </span>
      </div>

      <div className="card" style={{ padding: 8 }}>
        {cohort.map((row, i) => {
          const rank = i + 1;
          const showPromo = rank === PROMOTION_SLOTS + 1;
          const showDemo = rank === cohort.length - DEMOTION_SLOTS + 1;
          const medal = rank === 1 ? '#ffc800' : rank === 2 ? '#c0c0c0' : rank === 3 ? '#cd7f32' : null;
          return (
            <Fragment key={`${row.name}-${i}`}>
              {showPromo && <ZoneLine color="var(--green)" label="Promotion zone" up />}
              {showDemo && <ZoneLine color="var(--red)" label="Demotion zone" />}
              <motion.div
                className="row"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i, 12) * 0.025 }}
                style={{
                  gap: 12, padding: '10px 12px', borderRadius: 12,
                  background: row.isUser ? 'var(--blue-light)' : undefined,
                  border: row.isUser ? '2px solid var(--blue-border)' : '2px solid transparent',
                }}
                aria-current={row.isUser ? 'true' : undefined}
              >
                <span style={{ width: 28, textAlign: 'center', fontWeight: 900, color: medal ?? (rank <= PROMOTION_SLOTS ? 'var(--green)' : 'var(--text-muted)') }}>
                  {medal ? <Icon name="crown" size={22} color={medal} style={{ margin: '0 auto' }} /> : rank}
                </span>
                <span style={{ fontSize: 26, width: 40, height: 40, display: 'grid', placeItems: 'center', borderRadius: '50%', background: 'var(--surface-2)' }}>{row.avatar}</span>
                <span style={{ flex: 1, fontWeight: 800, color: row.isUser ? 'var(--blue-shadow)' : undefined }}>
                  {row.name}{row.isUser && row.name !== 'You' ? ' (you)' : ''}
                </span>
                <span className="muted" style={{ fontWeight: 800 }}>{row.xp} XP</span>
              </motion.div>
            </Fragment>
          );
        })}
      </div>

      <p className="faint center" style={{ fontSize: 13, marginTop: 16, lineHeight: 1.5 }}>
        You're #{place.rank}. Devlingo runs entirely on your device, so rivals are simulated pace-setters that earn XP steadily through the week, not real people.
      </p>

      <Sheet open={leagueResult !== null} onClose={dismissLeagueResult} label="Weekly results">
        {leagueResult && (
          <div className="stack center" style={{ gap: 14, alignItems: 'center' }}>
            <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 12 }}>
              <Icon name="shield" size={110} color={LEAGUE_META[leagueResult.newTier].color} />
            </motion.div>
            <h2>
              {leagueResult.outcome === 'promoted'
                ? `Promoted to ${LEAGUE_META[leagueResult.newTier].name}!`
                : leagueResult.outcome === 'demoted'
                  ? `Moved to ${LEAGUE_META[leagueResult.newTier].name}`
                  : `You stayed in ${LEAGUE_META[leagueResult.newTier].name}`}
            </h2>
            <p className="muted">You finished #{leagueResult.rank} with {leagueResult.finalXp} XP last week.</p>
            <button type="button" className="btn block" onClick={dismissLeagueResult}>Continue</button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function ZoneLine({ color, label, up }: { color: string; label: string; up?: boolean }) {
  return (
    <div className="row" style={{ gap: 8, padding: '8px 12px', color, fontSize: 12, fontWeight: 900, letterSpacing: 0.8, textTransform: 'uppercase' }}>
      <Icon name="chevron" size={14} color={color} style={{ transform: `rotate(${up ? -90 : 90}deg)` }} />
      {label}
      <span style={{ flex: 1, height: 2, background: color, opacity: 0.4, borderRadius: 1 }} />
    </div>
  );
}
