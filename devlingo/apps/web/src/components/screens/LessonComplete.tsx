import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { addDaysToKey, localDateKey, weekStartKey } from '@devlingo/core';
import { useApp } from '../../state/AppState';
import { navigate } from '../../lib/router';
import { sfx } from '../../lib/sound';
import { haptic } from '../../lib/haptics';
import { celebrate, clearConfetti } from '../../lib/confetti';
import { Icon } from '../ui/Icon';
import { Mascot } from '../ui/Mascot';
import { CountUp } from '../ui/primitives';
import { QuestUpdate } from '../rewards/QuestUpdate';
import { ChestReveal } from '../rewards/ChestReveal';
import { questChestRarity } from '@devlingo/core';
import { markAdvance } from '../../lib/pathAdvance';

type Step = 'stats' | 'streak' | 'quests' | 'rewards';

function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function describeInterval(days: number): string {
  if (days < 1) return 'later today';
  if (days < 1.5) return 'tomorrow';
  if (days < 30) return `in ${Math.round(days)} days`;
  return `in ${Math.round(days / 30)} months`;
}

export function LessonComplete() {
  const { pending, clearPending, user, now, claimQuestChest } = useApp();
  const [step, setStep] = useState<Step>('stats');
  // The quest whose chest is being opened, if any.
  const [chestFor, setChestFor] = useState<string | null>(null);

  useEffect(() => {
    if (!pending) navigate({ name: 'learn' }, { replace: true });
  }, [pending]);

  useEffect(() => {
    if (!pending || step !== 'stats') return;
    sfx.complete();
    haptic.success();
    const t = window.setTimeout(celebrate, 120);
    return () => window.clearTimeout(t);
  }, [pending, step]);

  if (!pending) return null;
  const { rewards } = pending;
  const s = rewards.summary;
  const hasStreak = Boolean(rewards.streakAdvance?.extended);
  const beforeQuests = pending.before.quests;
  const questsMoved =
    rewards.questsCompleted.length > 0 ||
    user.quests.some((q) => {
      const b = beforeQuests.find((x) => x.id === q.id && x.issuedDate === q.issuedDate);
      return (b?.progress ?? 0) < q.progress;
    });
  const hasAchievements = rewards.newAchievements.length > 0;
  // Chests waiting from quests this lesson completed.
  const chestsWaiting = rewards.questsCompleted.filter((id) => !user.quests.find((q) => q.id === id)?.claimed);

  const next = () => {
    if (step === 'quests' && chestsWaiting.length > 0) { setChestFor(chestsWaiting[0]!); return; }
    if (step === 'stats' && hasStreak) { setStep('streak'); sfx.streak(); haptic.success(); return; }
    if ((step === 'stats' || step === 'streak') && questsMoved) { setStep('quests'); return; }
    if (step !== 'rewards' && hasAchievements) { setStep('rewards'); sfx.reward(); haptic.reward(); return; }
    // A node finished for the first time: let the path play its catch-up.
    if (pending.nodeId && !pending.failed && !pending.before.nodes[pending.nodeId]?.complete) markAdvance(pending.nodeId);
    // Arrive on a clean path: the celebration's confetti would bury the catch-up.
    clearConfetti();
    clearPending();
    navigate({ name: 'learn' }, { replace: true });
  };
  const chestQuest = chestFor ? user.quests.find((q) => q.id === chestFor) : undefined;

  // Soonest upcoming review, as a concrete promise of when this comes back.
  const soonest = rewards.scheduled.length
    ? Math.min(...rewards.scheduled.map((x) => x.intervalDays).filter((d) => d >= 1).concat([Infinity]))
    : Infinity;

  return (
    <div className="page" style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 24, padding: '40px 0' }}>
        <AnimatePresence mode="wait">
          {step === 'stats' && (
            <motion.div key="stats" className="stack center" style={{ gap: 24, alignItems: 'center', width: '100%' }} exit={{ opacity: 0, x: -40 }}>
              <div className="halo"><Mascot mood="cheer" size={150} /></div>
              <motion.h1
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.15 }}
                className={s.perfect ? 'grad-text gold' : 'grad-text'}
                style={{ fontSize: 36 }}
              >
                {s.perfect ? 'Perfect lesson!' : pending.kind === 'practice' ? 'Practice complete!' : 'Lesson complete!'}
              </motion.h1>

              <div className="row" style={{ gap: 12, width: '100%', maxWidth: 440 }}>
                <StatCard color="var(--gold)" label="Total XP" icon="bolt" delay={0.35}>
                  <CountUp to={rewards.xp.total} delay={0.5} />
                </StatCard>
                <StatCard color="var(--ok)" label={s.accuracy >= 0.9 ? 'Amazing' : s.accuracy >= 0.7 ? 'Good' : 'Accuracy'} icon="target" delay={0.5}>
                  <CountUp to={Math.round(s.accuracy * 100)} delay={0.65} suffix="%" />
                </StatCard>
                <StatCard color="var(--brand)" label={s.durationMs < 120_000 ? 'Speedy' : 'Time'} icon="clock" delay={0.65}>
                  {formatDuration(s.durationMs)}
                </StatCard>
              </div>

              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="stack" style={{ gap: 8, width: '100%', maxWidth: 440 }}>
                {rewards.xp.items.map((item) => (
                  <div key={item.label} className="row muted" style={{ justifyContent: 'space-between', fontSize: 15 }}>
                    <span>{item.label}</span>
                    <b style={{ color: 'var(--gold-shadow)' }}>+{item.xp} XP</b>
                  </div>
                ))}
                {rewards.heartsEarned > 0 && (
                  <div className="row muted" style={{ justifyContent: 'space-between', fontSize: 15 }}>
                    <span>Practice reward</span>
                    <b className="row" style={{ color: 'var(--bad)', gap: 4 }}>+1 <Icon name="heart" size={16} /></b>
                  </div>
                )}
                {Number.isFinite(soonest) && (
                  <div className="card row" style={{ gap: 10, marginTop: 8, background: 'var(--surface-2)' }}>
                    <Icon name="sparkle" size={22} />
                    <span style={{ fontSize: 14 }}>
                      {s.conceptsReviewed.length} concepts saved to memory. First review {describeInterval(soonest)}.
                    </span>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}

          {step === 'streak' && rewards.streakAdvance && (
            <StreakStep
              key="streak"
              from={Math.max(0, rewards.streakAdvance.streak.current - 1)}
              to={rewards.streakAdvance.streak.current}
              history={rewards.streakAdvance.streak.history}
              today={localDateKey(now)}
              newRecord={rewards.streakAdvance.newRecord && rewards.streakAdvance.streak.current > 1}
              freezesUsed={rewards.streakAdvance.freezesUsed}
            />
          )}

          {step === 'quests' && (
            <QuestUpdate key="quests" before={beforeQuests} after={user.quests} completedIds={rewards.questsCompleted} />
          )}

          {step === 'rewards' && (
            <motion.div key="rewards" className="stack center" style={{ gap: 16, alignItems: 'center', width: '100%', maxWidth: 440 }} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }}>
              <Icon name="chestOpen" size={110} />
              <h1>Achievement unlocked</h1>
              {rewards.newAchievements.map((a, i) => {
                const def = user.achievements.find((x) => x.id === a.id);
                return (
                  <motion.div key={a.id} className="card row" style={{ gap: 14, width: '100%' }} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 * i }}>
                    <Icon name="trophy" size={40} />
                    <div className="stack" style={{ textAlign: 'left' }}>
                      <b>{def?.title ?? a.id} · Level {a.level}</b>
                      <span className="muted" style={{ fontSize: 14 }}>{def?.description}: {a.tier}</span>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div style={{ padding: '16px 0 calc(24px + var(--safe-bottom))' }}>
        <motion.button
          type="button"
          className={`btn block${step === 'streak' ? ' orange' : ''}`}
          onClick={next}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: step === 'stats' ? 0.9 : 0.4 }}
          autoFocus
        >
          {step === 'quests' && chestsWaiting.length > 0 ? 'Open chest' : 'Continue'}
        </motion.button>
      </div>
      {chestQuest && (
        <ChestReveal
          key={chestQuest.id}
          start={questChestRarity(chestQuest.xpReward)}
          totalXp={user.totalXp}
          onDone={(reward) => {
            claimQuestChest(chestQuest.id, reward);
            setChestFor(null);
          }}
        />
      )}
    </div>
  );
}

function StatCard({ color, label, icon, delay, children }: { color: string; label: string; icon: 'bolt' | 'target' | 'clock'; delay: number; children: React.ReactNode }) {
  return (
    <motion.div
      className="statcard"
      style={{ ['--c' as string]: color }}
      initial={{ y: 30, opacity: 0, scale: 0.8 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 380, damping: 18, delay }}
    >
      <div className="h">{label}</div>
      <div className="v">
        <Icon name={icon} size={22} color={color} />
        {children}
      </div>
    </motion.div>
  );
}

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function StreakStep({ from, to, history, today, newRecord, freezesUsed }: {
  from: number; to: number; history: string[]; today: string; newRecord: boolean; freezesUsed: number;
}) {
  const [shown, setShown] = useState(from);
  useEffect(() => {
    const t = window.setTimeout(() => setShown(to), 650);
    return () => window.clearTimeout(t);
  }, [to]);
  const monday = weekStartKey(new Date(`${today}T12:00:00`));
  const week = DAY_LABELS.map((_, i) => addDaysToKey(monday, i));
  const met = new Set(history);

  return (
    <motion.div className="stack center" style={{ gap: 18, alignItems: 'center', width: '100%' }} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
      <motion.div
        initial={{ scale: 0.3, rotate: -20 }}
        animate={{ scale: [0.3, 1.25, 1], rotate: 0 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        style={{ position: 'relative' }}
      >
        <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 1.2, repeat: Infinity, delay: 0.8 }}>
          <Icon name="flame" size={150} />
        </motion.div>
      </motion.div>

      {/* The day count rolls over like an odometer. */}
      <div style={{ height: 84, overflow: 'hidden', position: 'relative', width: 200 }}>
        <AnimatePresence initial={false}>
          <motion.div
            key={shown}
            initial={{ y: 84 }}
            animate={{ y: 0 }}
            exit={{ y: -84 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            style={{ position: 'absolute', inset: 0, fontSize: 76, fontWeight: 900, color: 'var(--ember)', lineHeight: '84px' }}
          >
            {shown}
          </motion.div>
        </AnimatePresence>
      </div>
      <h1 style={{ color: 'var(--ember)', marginTop: -8 }}>day streak!</h1>

      <div className="card row" style={{ gap: 6, justifyContent: 'space-between', width: '100%', maxWidth: 380 }}>
        {week.map((day, i) => {
          const done = met.has(day);
          const isToday = day === today;
          return (
            <div key={day} className="stack" style={{ alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 13, color: isToday ? 'var(--ember)' : 'var(--text-faint)', fontWeight: 900 }}>{DAY_LABELS[i]}</span>
              <motion.span
                initial={isToday ? { scale: 0 } : false}
                animate={{ scale: 1 }}
                transition={{ delay: 0.9, type: 'spring', stiffness: 500, damping: 14 }}
                style={{
                  width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center',
                  background: done ? 'var(--ember)' : 'var(--border)',
                }}
              >
                {done && <Icon name="check" size={16} color="#fff" />}
              </motion.span>
            </div>
          );
        })}
      </div>

      <p className="muted" style={{ fontSize: 16, maxWidth: 340 }}>
        {freezesUsed > 0
          ? `A streak freeze covered the day you missed. Your streak is safe!`
          : newRecord
            ? 'New personal best! Keep it going tomorrow.'
            : to === 1
              ? "You started a streak! Come back tomorrow to grow it."
              : 'Practise each day to keep your streak alive.'}
      </p>
    </motion.div>
  );
}
