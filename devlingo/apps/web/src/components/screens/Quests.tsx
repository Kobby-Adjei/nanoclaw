import { motion } from 'framer-motion';
import { useState } from 'react';
import { questChestRarity, questComplete } from '@devlingo/core';
import { useApp } from '../../state/AppState';
import { sfx } from '../../lib/sound';
import { haptic } from '../../lib/haptics';
import { ChestReveal } from '../rewards/ChestReveal';
import { Icon } from '../ui/Icon';
import { Mascot } from '../ui/Mascot';

function untilMidnight(now: Date): string {
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const mins = Math.max(0, Math.round((end.getTime() - now.getTime()) / 60000));
  return mins >= 60 ? `${Math.floor(mins / 60)} hours` : `${mins} minutes`;
}

export function Quests() {
  const { user, now, claimQuestChest } = useApp();
  const [chestFor, setChestFor] = useState<string | null>(null);
  const chestQuest = chestFor ? user.quests.find((q) => q.id === chestFor) : undefined;
  return (
    <div className="page" style={{ paddingBottom: 32 }}>
      <div className="card row" style={{ gap: 16, margin: '24px 0 20px', background: 'var(--plum)', borderColor: 'var(--plum-shadow)', color: '#fff' }}>
        <div className="stack" style={{ flex: 1, gap: 6 }}>
          <h2 style={{ color: '#fff' }}>Daily quests</h2>
          <p style={{ opacity: 0.9 }}>Complete quests to earn bonus XP. New quests in {untilMidnight(now)}.</p>
        </div>
        <Mascot mood="happy" size={86} />
      </div>
      <div className="stack" style={{ gap: 12 }}>
        {user.quests.map((q, i) => {
          const done = questComplete(q);
          const pct = Math.min(1, q.progress / q.target);
          return (
            <motion.div
              key={q.id}
              className="card row"
              style={{ gap: 14 }}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <Icon name={q.kind === 'earn_xp' ? 'bolt' : q.kind === 'perfect_lessons' ? 'target' : q.kind === 'review_cards' ? 'dumbbell' : q.kind === 'no_mistakes_streak' ? 'flame' : 'star'} size={40} color={q.kind === 'review_cards' ? 'var(--brand)' : undefined} />
              <div className="stack" style={{ flex: 1, gap: 8, minWidth: 0 }}>
                <b>{q.description}</b>
                <div className="row" style={{ gap: 10 }}>
                  <div className="bar" style={{ flex: 1, height: 18, position: 'relative' }}>
                    <motion.div initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.2 + i * 0.08 }} />
                    <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 900, color: pct > 0.5 ? '#fff' : 'var(--text-muted)' }}>
                      {q.progress} / {q.target}
                    </span>
                  </div>
                  {q.claimed ? (
                    <Icon name="chestOpen" size={34} />
                  ) : done ? (
                    <motion.button
                      type="button"
                      className="btn yellow"
                      style={{ minHeight: 40, padding: '0 14px', fontSize: 13 }}
                      animate={{ scale: [1, 1.08, 1] }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                      onClick={() => {
                        sfx.tap();
                        haptic.tap();
                        setChestFor(q.id);
                      }}
                    >
                      Open chest
                    </motion.button>
                  ) : (
                    <Icon name="chest" size={34} style={{ filter: 'grayscale(0.6) opacity(0.7)' }} />
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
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
