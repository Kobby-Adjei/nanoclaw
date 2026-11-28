import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../../lib/sound';
import { haptic } from '../../../lib/haptics';
import { CodeView } from '../../ui/primitives';
import { Icon } from '../../ui/Icon';
import type { ExerciseProps } from './shared';

/** The browser's speech recognizer, where one exists (Chrome, Edge, Safari 14.5+). */
type Recognizer = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
};
function recognizerCtor(): (new () => Recognizer) | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}
function makeRecognizer(): Recognizer | null {
  const Ctor = recognizerCtor();
  return Ctor ? new Ctor() : null;
}

/**
 * An interview question. Answer it out loud or in text, then reveal a model
 * answer and tick off the key points you actually covered. The share you tick
 * is the grade, and it feeds spaced repetition: a shaky answer comes back soon.
 */
export function ExplainEx({ exercise: e, onAnswer, checked }: ExerciseProps<'explain'>) {
  const [response, setResponse] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [hits, setHits] = useState<number[]>([]);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognizer | null>(null);
  // Only offer the mic where the browser can actually transcribe speech.
  const canListen = recognizerCtor() !== undefined;
  const base = useRef('');

  useEffect(() => () => rec.current?.stop(), []);

  // CHECK unlocks once the answer is revealed; ticking nothing is an honest zero.
  useEffect(() => {
    onAnswer(revealed ? { kind: 'explain', response, hitPoints: hits } : null);
  }, [revealed, response, hits, onAnswer]);

  const toggleMic = () => {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const r = makeRecognizer();
    if (!r) return;
    rec.current = r;
    r.lang = 'en-US';
    r.continuous = true;
    r.interimResults = true;
    base.current = response ? `${response.trim()} ` : '';
    r.onresult = (ev) => {
      let text = '';
      for (let i = 0; i < ev.results.length; i += 1) text += ev.results[i]![0]!.transcript;
      setResponse(base.current + text);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    r.start();
    setListening(true);
    haptic.tap();
  };

  const toggle = (i: number) => {
    if (checked) return;
    sfx.tap();
    haptic.tap();
    setHits((h) => (h.includes(i) ? h.filter((x) => x !== i) : [...h, i]));
  };

  return (
    <div className="stack" style={{ gap: 14 }}>
      {e.context && <p className="muted" style={{ fontSize: 15, lineHeight: 1.5 }}>{e.context}</p>}

      {/* The interviewer speaks in a chat bubble. */}
      <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
        <div style={{ flex: 'none', width: 40, height: 40, borderRadius: '50%', background: 'var(--brand-light)', display: 'grid', placeItems: 'center', fontSize: 20 }} aria-hidden>
          🎙️
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.94, x: -6 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          className="card"
          style={{ borderTopLeftRadius: 6, flex: 1 }}
        >
          <div className="faint" style={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 4 }}>
            {e.asker ?? 'Interviewer'}
          </div>
          <h2 className="lesson-prompt" style={{ margin: 0, fontSize: 19 }}>{e.prompt}</h2>
        </motion.div>
      </div>
      {e.code && <CodeView block={e.code} />}

      {!revealed ? (
        <>
          <div style={{ position: 'relative' }}>
            <textarea
              className="text"
              rows={5}
              value={response}
              placeholder={canListen ? 'Answer out loud with the mic, or type it here…' : 'Say it out loud, or type your answer here…'}
              aria-label="Your answer"
              onChange={(ev) => setResponse(ev.target.value)}
              style={{ fontFamily: 'var(--font)', fontSize: 16, paddingRight: canListen ? 56 : undefined }}
            />
            {canListen && (
              <motion.button
                type="button"
                aria-label={listening ? 'Stop listening' : 'Answer with your voice'}
                aria-pressed={listening}
                onClick={toggleMic}
                animate={listening ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                transition={listening ? { duration: 1, repeat: Infinity } : undefined}
                style={{
                  position: 'absolute', right: 10, top: 10, width: 40, height: 40, borderRadius: '50%',
                  display: 'grid', placeItems: 'center',
                  background: listening ? 'var(--bad)' : 'var(--brand)', color: '#fff',
                  boxShadow: listening ? '0 0 0 6px color-mix(in srgb, var(--bad) 25%, transparent)' : '0 3px 0 var(--brand-shadow)',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15Zm6-3.5a6 6 0 0 1-12 0H4a8 8 0 0 0 7 7.9V22h2v-2.6a8 8 0 0 0 7-7.9h-2Z" /></svg>
              </motion.button>
            )}
          </div>
          <button type="button" className="btn ghost block" onClick={() => { rec.current?.stop(); sfx.tap(); setRevealed(true); }}>
            <Icon name="bulb" size={20} /> Reveal model answer
          </button>
          <p className="faint center" style={{ fontSize: 13 }}>Answer first, even roughly. Then compare honestly.</p>
        </>
      ) : (
        <AnimatePresence>
          <motion.div key="reveal" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="stack" style={{ gap: 12 }}>
            <div className="card" style={{ background: 'var(--surface-2)' }}>
              <b style={{ fontSize: 14 }}>A strong answer</b>
              <p style={{ marginTop: 6, fontWeight: 600, lineHeight: 1.55, fontSize: 15 }}>{e.modelAnswer}</p>
            </div>
            <b style={{ fontSize: 15 }}>Which of these did you cover?</b>
            {e.keyPoints.map((point, i) => {
              const on = hits.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  className={`tile${on ? ' selected' : ''}`}
                  disabled={checked}
                  onClick={() => toggle(i)}
                  style={{ fontSize: 15, minHeight: 50, padding: '10px 14px' }}
                >
                  <span className="key" style={on ? { background: 'currentColor', borderColor: 'currentColor' } : undefined}>
                    {on ? <Icon name="check" size={16} color="#fff" /> : null}
                  </span>
                  <span>{point}</span>
                </button>
              );
            })}
            {e.followUp && (
              <div className="card row" style={{ gap: 10, borderStyle: 'dashed' }}>
                <span aria-hidden>👀</span>
                <span style={{ fontSize: 14 }}><b>Likely follow-up:</b> {e.followUp}</span>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
