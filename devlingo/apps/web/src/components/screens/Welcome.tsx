import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { DAILY_GOALS } from '@devlingo/core';
import { TRACKS } from '@devlingo/content';
import { useApp } from '../../state/AppState';
import { navigate } from '../../lib/router';
import { sfx } from '../../lib/sound';
import { Mascot } from '../ui/Mascot';

type Step = 'hello' | 'track' | 'goal';

export function Welcome({ onDone }: { onDone(): void }) {
  const { user, update, setTrack } = useApp();
  const [step, setStep] = useState<Step>('hello');
  const [goal, setGoal] = useState(user.dailyGoal);
  const [track, setTrackId] = useState(user.activeTrackId);
  const order: Step[] = ['hello', 'track', 'goal'];
  const pct = (order.indexOf(step) + 1) / order.length;

  const finish = () => {
    setTrack(track);
    update((u) => ({ ...u, dailyGoal: goal }));
    sfx.complete();
    onDone();
    navigate({ name: 'learn' }, { replace: true });
  };

  return (
    <div className="page" style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="lesson-top">
        <div className="progress"><motion.div className="fill" animate={{ width: `${pct * 100}%` }} transition={{ type: 'spring', stiffness: 170, damping: 18 }} /></div>
      </div>
      <div style={{ flex: 1, paddingTop: 16 }}>
        <AnimatePresence mode="wait">
          {step === 'hello' && (
            <motion.div key="hello" className="stack center" style={{ gap: 18, alignItems: 'center', paddingTop: 40 }} exit={{ opacity: 0, x: -40 }}>
              <Mascot mood="wave" size={170} />
              <SpeechBubble>Hi there! I'm Byte.</SpeechBubble>
              <h1 style={{ maxWidth: 420 }}>Learn to code, design systems, and understand AI. A few minutes a day.</h1>
              <p className="muted" style={{ fontSize: 17, maxWidth: 400 }}>
                Short lessons, instant feedback, and spaced repetition that brings each idea back right before you'd forget it.
              </p>
            </motion.div>
          )}
          {step === 'track' && (
            <motion.div key="track" className="stack" style={{ gap: 14 }} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
              <div className="row" style={{ gap: 12 }}>
                <Mascot mood="think" size={80} />
                <SpeechBubble>What do you want to learn first?</SpeechBubble>
              </div>
              {TRACKS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`tile${track === t.id ? ' selected' : ''}`}
                  onClick={() => { sfx.tap(); setTrackId(t.id); }}
                  aria-pressed={track === t.id}
                  style={{ padding: 18 }}
                >
                  <span style={{ fontSize: 40 }}>{t.icon}</span>
                  <span className="stack" style={{ gap: 4 }}>
                    <span style={{ fontSize: 19 }}>{t.title}</span>
                    <span className="muted" style={{ fontSize: 14, fontWeight: 700 }}>{t.subtitle}</span>
                  </span>
                </button>
              ))}
              <p className="faint" style={{ fontSize: 13 }}>You can switch or add courses any time.</p>
            </motion.div>
          )}
          {step === 'goal' && (
            <motion.div key="goal" className="stack" style={{ gap: 12 }} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <div className="row" style={{ gap: 12 }}>
                <Mascot mood="happy" size={80} />
                <SpeechBubble>What's your daily goal?</SpeechBubble>
              </div>
              <div className="card stack" style={{ padding: 0, overflow: 'hidden' }}>
                {DAILY_GOALS.map((g, i) => (
                  <button
                    key={g.xp}
                    type="button"
                    onClick={() => { sfx.tap(); setGoal(g.xp); }}
                    aria-pressed={goal === g.xp}
                    className="row"
                    style={{
                      justifyContent: 'space-between', padding: '18px 18px', fontSize: 18,
                      borderTop: i ? '2px solid var(--border)' : undefined,
                      background: goal === g.xp ? 'var(--brand-light)' : undefined,
                      color: goal === g.xp ? 'var(--brand-shadow)' : undefined,
                    }}
                  >
                    <b>{g.label}</b>
                    <span className="muted">{g.description}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div style={{ padding: '16px 0 calc(24px + var(--safe-bottom))' }}>
        <button
          type="button"
          className="btn block"
          onClick={() => {
            sfx.tap();
            if (step === 'hello') setStep('track');
            else if (step === 'track') setStep('goal');
            else finish();
          }}
        >
          {step === 'goal' ? "Let's go" : 'Continue'}
        </button>
      </div>
    </div>
  );
}

function SpeechBubble({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 18, delay: 0.15 }}
      style={{ padding: '12px 16px', borderRadius: 16, border: '2px solid var(--border)', fontSize: 17, fontWeight: 800, background: 'var(--surface)' }}
    >
      {children}
    </motion.div>
  );
}
