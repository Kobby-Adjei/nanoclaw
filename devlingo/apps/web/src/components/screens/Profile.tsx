import { motion } from 'framer-motion';
import { useRef, useState } from 'react';
import {
  achievementLevel,
  achievementProgress,
  cardStrength,
  DAILY_GOALS,
  effectiveStreak,
  formatCountdown,
  LEAGUE_META,
  localDateKey,
  msUntilNextHeart,
  refillHearts,
  reviewForecast,
  strengthBuckets,
  type ExerciseKind,
} from '@devlingo/core';
import { getContentIndex, TRACKS } from '@devlingo/content';
import { useApp } from '../../state/AppState';
import { navigate } from '../../lib/router';
import { Icon, type IconName } from '../ui/Icon';
import { Sheet } from '../ui/primitives';
import { forgetDevice, setPublicOnly, vaultState } from '../../lib/vault';
import { SyncSection } from './SyncSection';

const AVATARS = ['🧑‍💻', '👩‍💻', '👨‍💻', '🦊', '🐼', '🦉', '🐙', '🦁', '🐸', '🤖', '🚀', '🧠'];

const KIND_LABEL: Record<ExerciseKind, string> = {
  choice: 'Multiple choice', multi_choice: 'Select all', assemble: 'Build the answer', fill_blank: 'Fill the blanks',
  match_pairs: 'Match pairs', order_lines: 'Order lines', predict_output: 'Predict output', code_write: 'Write code',
  numeric: 'Calculate', design_build: 'System design builds', rank: 'Rank trade-offs', true_false: 'True or false', hotspot: 'Find the bug', explain: 'Interview answers',
};

const ACH_ICON: Record<string, IconName> = {
  wildfire: 'flame', sage: 'bolt', scholar: 'book', sharpshooter: 'target', champion: 'trophy', architect: 'blueprint', shipper: 'terminal',
};

export function Profile() {
  const { user, now, update, repo } = useApp();
  const [editName, setEditName] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const index = getContentIndex();
  const today = localDateKey(now);
  const track = TRACKS.find((t) => t.id === user.activeTrackId) ?? TRACKS[0]!;

  const buckets = strengthBuckets(user, now);
  const forecast = reviewForecast(user, now, 7);
  const maxForecast = Math.max(1, ...forecast);
  const trackConcepts = track.concepts
    .map((c) => ({ c, card: user.cards[c.id] }))
    .filter((x) => x.card && x.card.phase !== 'new')
    .map((x) => ({ ...x, strength: cardStrength(x.card!, now) }))
    .sort((a, b) => a.strength - b.strength);

  const exportBackup = () => {
    const blob = new Blob([repo.exportJson(user, now)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devlingo-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importBackup = async (file: File) => {
    try {
      const restored = repo.parseBackup(await file.text(), new Date(), TRACKS[0]!.id);
      update(() => restored);
      setImportError(null);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Could not read that file.');
    }
  };

  const stats: Array<{ icon: IconName; value: string | number; label: string; color?: string }> = [
    { icon: 'flame', value: effectiveStreak(user.streak, today), label: 'Day streak' },
    { icon: 'bolt', value: user.totalXp, label: 'Total XP' },
    { icon: 'shield', value: LEAGUE_META[user.league.tier].name, label: 'League', color: LEAGUE_META[user.league.tier].color },
    { icon: 'star', value: user.lessonsCompleted, label: 'Lessons' },
  ];

  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      {/* Header */}
      <div className="row" style={{ gap: 16, padding: '24px 0 20px', borderBottom: '2px solid var(--border)' }}>
        <button
          type="button"
          aria-label="Change avatar"
          onClick={() => update((u) => ({ ...u, avatar: AVATARS[(AVATARS.indexOf(u.avatar) + 1) % AVATARS.length]! }))}
          style={{ fontSize: 56, width: 92, height: 92, borderRadius: '50%', background: 'var(--surface-2)', border: '3px dashed var(--border-strong)', display: 'grid', placeItems: 'center' }}
        >
          {user.avatar}
        </button>
        <div className="stack" style={{ gap: 4, minWidth: 0, flex: 1 }}>
          {editName ? (
            <input
              className="text"
              autoFocus
              defaultValue={user.name}
              maxLength={24}
              aria-label="Your name"
              onBlur={(e) => { const v = e.target.value.trim(); if (v) update((u) => ({ ...u, name: v })); setEditName(false); }}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            />
          ) : (
            <button type="button" onClick={() => setEditName(true)} style={{ textAlign: 'left' }}>
              <h1>{user.name} <Icon name="gear" size={16} color="var(--text-faint)" style={{ display: 'inline', verticalAlign: 'middle' }} /></h1>
            </button>
          )}
          <span className="muted">Joined {new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
          <span className="muted" style={{ fontSize: 14 }}>{user.enrolledTrackIds.map((id) => TRACKS.find((t) => t.id === id)?.icon).join(' ')}</span>
        </div>
      </div>

      <Section title="Statistics">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {stats.map((s) => (
            <div key={s.label} className="card row" style={{ gap: 10, padding: 12 }}>
              <Icon name={s.icon} size={28} color={s.color} />
              <div className="stack">
                <b style={{ fontSize: 18 }}>{s.value}</b>
                <span className="muted" style={{ fontSize: 13 }}>{s.label}</span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Memory strength" subtitle="How likely you are to recall each concept right now, from the FSRS memory model.">
        <div className="row" style={{ gap: 10, marginBottom: 14 }}>
          <Bucket n={buckets.solid.length} label="Solid" color="var(--ok)" />
          <Bucket n={buckets.fading.length} label="Fading" color="var(--gold-shadow)" />
          <Bucket n={buckets.weak.length} label="Weak" color="var(--bad)" />
        </div>
        {trackConcepts.length === 0 ? (
          <p className="muted">Finish a {track.title} lesson to start tracking concepts.</p>
        ) : (
          <div className="card stack" style={{ gap: 10 }}>
            {trackConcepts.slice(0, 10).map(({ c, card, strength }) => (
              <div key={c.id} className="stack" style={{ gap: 4 }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
                  <span>{c.name}</span>
                  <span className="muted">{Math.round(strength * 100)}% · due {relDue(card!.due, now)}</span>
                </div>
                <div className="bar" style={{ height: 10 }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${strength * 100}%` }}
                    style={{ background: strength >= 0.9 ? 'var(--ok)' : strength >= 0.7 ? 'var(--gold)' : 'var(--bad)' }}
                  />
                </div>
              </div>
            ))}
            {trackConcepts.length > 10 && <span className="faint" style={{ fontSize: 13 }}>+ {trackConcepts.length - 10} more</span>}
            <button type="button" className="btn blue block" style={{ marginTop: 6 }} onClick={() => navigate({ name: 'review' })}>
              <Icon name="dumbbell" size={20} color="#fff" /> Practise weakest
            </button>
          </div>
        )}
      </Section>

      <Section title="Upcoming reviews">
        <div className="card row" style={{ alignItems: 'flex-end', gap: 8, height: 140, paddingTop: 20 }}>
          {forecast.map((n, i) => (
            <div key={i} className="stack" style={{ flex: 1, alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
              <span className="muted" style={{ fontSize: 12 }}>{n || ''}</span>
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${(n / maxForecast) * 70}%` }}
                transition={{ delay: i * 0.05, type: 'spring', stiffness: 160, damping: 20 }}
                style={{ width: '100%', minHeight: n ? 6 : 2, borderRadius: 6, background: i === 0 ? 'var(--brand)' : 'var(--brand-border)' }}
              />
              <span className="faint" style={{ fontSize: 12 }}>{i === 0 ? 'Now' : new Date(now.getTime() + i * 86_400_000).toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
            </div>
          ))}
        </div>
      </Section>

      {Object.keys(user.kindStats).length > 0 && (
        <Section title="Accuracy by exercise">
          <div className="card stack" style={{ gap: 10 }}>
            {(Object.entries(user.kindStats) as Array<[ExerciseKind, { seen: number; correct: number }]>)
              .sort((a, b) => a[1].correct / a[1].seen - b[1].correct / b[1].seen)
              .map(([kind, s]) => (
                <div key={kind} className="row" style={{ justifyContent: 'space-between', fontSize: 15 }}>
                  <span>{KIND_LABEL[kind]}</span>
                  <span className="muted">{Math.round((s.correct / s.seen) * 100)}% <span className="faint">({s.seen})</span></span>
                </div>
              ))}
          </div>
        </Section>
      )}

      <Section title="Achievements">
        <div className="card stack" style={{ gap: 0, padding: 0 }}>
          {user.achievements.map((a, i) => {
            const level = achievementLevel(a.tiers, a.value);
            const nextTier = a.tiers[level];
            return (
              <div key={a.id} className="row" style={{ gap: 14, padding: 14, borderTop: i ? '2px solid var(--border)' : undefined }}>
                <div style={{ position: 'relative', filter: level ? undefined : 'grayscale(1) opacity(0.5)' }}>
                  <Icon name={ACH_ICON[a.id] ?? 'star'} size={46} />
                  <span style={{ position: 'absolute', bottom: -6, left: '50%', transform: 'translateX(-50%)', fontSize: 11, fontWeight: 900, background: 'var(--surface)', padding: '0 5px', borderRadius: 6, border: '2px solid var(--border)', whiteSpace: 'nowrap' }}>
                    LV {level}
                  </span>
                </div>
                <div className="stack" style={{ flex: 1, gap: 6, minWidth: 0 }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <b>{a.title}</b>
                    <span className="muted" style={{ fontSize: 13 }}>{nextTier ? `${a.value}/${nextTier}` : 'Max'}</span>
                  </div>
                  <div className="bar" style={{ height: 10 }}><div style={{ width: `${achievementProgress(a) * 100}%` }} /></div>
                  <span className="muted" style={{ fontSize: 13 }}>{a.description}</span>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Settings">
        <div className="card stack" style={{ gap: 16 }}>
          <div className="stack" style={{ gap: 8 }}>
            <b>Daily goal</b>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {DAILY_GOALS.map((g) => (
                <button
                  key={g.xp}
                  type="button"
                  className={`tile${user.dailyGoal === g.xp ? ' selected' : ''}`}
                  style={{ flexDirection: 'column', gap: 2, padding: 8, minHeight: 64, justifyContent: 'center', fontSize: 14 }}
                  onClick={() => update((u) => ({ ...u, dailyGoal: g.xp }))}
                  aria-pressed={user.dailyGoal === g.xp}
                >
                  <span>{g.label}</span>
                  <span className="muted" style={{ fontSize: 12 }}>{g.xp} XP</span>
                </button>
              ))}
            </div>
          </div>
          <Toggle label="Sound effects" icon={user.settings.sound ? 'volume' : 'mute'} on={user.settings.sound} onChange={(v) => update((u) => ({ ...u, settings: { ...u.settings, sound: v } }))} />
          <Toggle
            label="Byte's voice"
            hint="Byte reads new ideas out loud in his own voice. Needs Sound effects on."
            icon="volume"
            on={user.settings.voice !== false}
            onChange={(v) => update((u) => ({ ...u, settings: { ...u.settings, voice: v } }))}
          />
          <Toggle label="Vibration" icon="sparkle" on={user.settings.haptics} onChange={(v) => update((u) => ({ ...u, settings: { ...u.settings, haptics: v } }))} />
          <Toggle
            label="Unlimited hearts"
            hint="Mistakes never end a lesson. Turn this on if hearts stress you out more than they help."
            icon="infinity"
            on={user.hearts.unlimited}
            onChange={(v) => update((u) => ({ ...u, hearts: { ...refillHearts(u.hearts), unlimited: v } }))}
          />
          {!user.hearts.unlimited && user.hearts.count < user.hearts.max && (
            <p className="muted" style={{ fontSize: 14 }}>
              <Icon name="heart" size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> {user.hearts.count}/{user.hearts.max} · next heart in {formatCountdown(msUntilNextHeart(user.hearts, now))}
            </p>
          )}
        </div>
      </Section>

      {vaultState !== 'none' && (
      <Section
        title="Project courses"
        subtitle={
          vaultState === 'unlocked'
            ? 'Campus One, Registro and Guru are open on this device.'
            : 'Your Campus One, Registro and Guru courses are locked.'
        }
      >
        {vaultState === 'unlocked' ? (
          <button
            type="button"
            className="btn ghost block"
            onClick={() => {
              // Forget the key and come back to the unlock screen.
              void forgetDevice().then(() => window.location.reload());
            }}
          >
            <Icon name="lock" size={20} color="var(--brand)" /> Lock on this device
          </button>
        ) : (
          <button
            type="button"
            className="btn ghost block"
            onClick={() => {
              setPublicOnly(false);
              window.location.reload();
            }}
          >
            <Icon name="lock" size={20} color="var(--brand)" /> Unlock my projects
          </button>
        )}
      </Section>
      )}

      <Section title="Sync across devices" subtitle="Back up your progress and pick it up on your phone or laptop. It's encrypted on this device before it's uploaded, and there's no account: a private code links your devices.">
        <SyncSection />
      </Section>

      <Section title="Your data" subtitle="Progress lives in this browser, plus your encrypted cloud copy when sync is on. Export a backup file any time.">
        <div className="stack" style={{ gap: 10 }}>
          <button type="button" className="btn ghost block" onClick={exportBackup}><Icon name="download" size={20} color="var(--brand)" /> Export backup</button>
          <button type="button" className="btn ghost block" onClick={() => fileRef.current?.click()}><Icon name="upload" size={20} color="var(--brand)" /> Import backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importBackup(f); e.target.value = ''; }} />
          {importError && <p style={{ color: 'var(--bad)', fontSize: 14 }}>{importError}</p>}
          <button type="button" className="btn plain block" style={{ color: 'var(--bad)' }} onClick={() => setConfirmReset(true)}>Reset all progress</button>
        </div>
      </Section>

      <p className="faint center" style={{ fontSize: 12, marginTop: 24 }}>
        {index.exerciseById.size} exercises · {index.conceptById.size} concepts · {TRACKS.length} courses
      </p>

      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)} label="Reset progress">
        <div className="stack center" style={{ gap: 14 }}>
          <h2>Reset everything?</h2>
          <p className="muted">Your streak, XP, and every memory you've built will be erased from this device. This can't be undone.</p>
          <button
            type="button"
            className="btn red block"
            onClick={async () => { await repo.reset(); window.location.hash = '#/welcome'; window.location.reload(); }}
          >
            Reset progress
          </button>
          <button type="button" className="btn plain block" onClick={() => setConfirmReset(false)}>Cancel</button>
        </div>
      </Sheet>
    </div>
  );
}

function relDue(iso: string, now: Date): string {
  const days = (new Date(iso).getTime() - now.getTime()) / 86_400_000;
  if (days <= 0) return 'now';
  if (days < 1) return 'today';
  if (days < 2) return 'tomorrow';
  if (days < 60) return `in ${Math.round(days)}d`;
  return `in ${Math.round(days / 30)}mo`;
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section style={{ marginTop: 28 }}>
      <h2 style={{ marginBottom: subtitle ? 4 : 12 }}>{title}</h2>
      {subtitle && <p className="muted" style={{ fontSize: 14, marginBottom: 12 }}>{subtitle}</p>}
      {children}
    </section>
  );
}

function Bucket({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <div className="card center" style={{ flex: 1, padding: 12 }}>
      <div style={{ fontSize: 26, fontWeight: 900, color }}>{n}</div>
      <div className="muted" style={{ fontSize: 13 }}>{label}</div>
    </div>
  );
}

function Toggle({ label, hint, icon, on, onChange }: { label: string; hint?: string; icon: IconName; on: boolean; onChange(v: boolean): void }) {
  return (
    <label className="row" style={{ gap: 12, cursor: 'pointer', alignItems: 'flex-start' }}>
      <Icon name={icon} size={24} color="var(--text-muted)" style={{ marginTop: 2 }} />
      <span className="stack" style={{ flex: 1, gap: 2 }}>
        <span>{label}</span>
        {hint && <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>{hint}</span>}
      </span>
      <input type="checkbox" className="visually-hidden" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <motion.span
        aria-hidden
        animate={{ background: on ? 'var(--ok)' : 'var(--border)' }}
        style={{ width: 52, height: 30, borderRadius: 15, padding: 3, display: 'flex', justifyContent: on ? 'flex-end' : 'flex-start', flex: 'none' }}
      >
        <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 32 }} style={{ width: 24, height: 24, borderRadius: 12, background: '#fff', boxShadow: '0 2px 0 rgba(0,0,0,0.15)' }} />
      </motion.span>
    </label>
  );
}
