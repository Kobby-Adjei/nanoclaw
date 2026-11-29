import { useState, type FormEvent, type ReactElement } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import type { Track } from '@devlingo/core';
import { Mascot, type Mood } from '../ui/Mascot';
import { sfx } from '../../lib/sound';
import { haptic } from '../../lib/haptics';
import { SealError, newerVersionAvailable, setPublicOnly, unlock } from '../../lib/vault';

/**
 * Opens the courses written from private code. Shown on launch until this
 * device remembers the key, or the learner chooses the public courses only.
 */
export function Unlock({ onOpen, onSkip }: { onOpen: (tracks: Track[]) => void; onSkip: () => void }): ReactElement {
  const [passphrase, setPassphrase] = useState('');
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mood, setMood] = useState<Mood>('think');
  const shake = useAnimationControls();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !passphrase.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const tracks = await unlock(passphrase, remember);
      setMood('cheer');
      sfx.unlock();
      haptic.success();
      // Let Byte celebrate for a beat before the app takes over.
      window.setTimeout(() => onOpen(tracks), 900);
    } catch (err) {
      // An old copy of the app can't open courses re-sealed since it loaded.
      if (err instanceof SealError && (await newerVersionAvailable())) {
        setError('Updating to the latest version… enter your passphrase again in a moment.');
        window.setTimeout(() => window.location.reload(), 1200);
        return;
      }
      setBusy(false);
      setMood('sad');
      sfx.wrong();
      haptic.wrong();
      void shake.start({ x: [0, -12, 11, -8, 6, -3, 0], transition: { duration: 0.45 } });
      setError(
        err instanceof SealError
          ? "That passphrase didn't open them. Check the words and the number at the end; spaces, dashes and capitals don't matter."
          : 'Something went wrong opening the courses. Try again.',
      );
    }
  };

  return (
    <div style={{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: '32px 20px', background: 'linear-gradient(155deg, var(--brand), var(--brand-2))' }}>
      <div className="stack" style={{ width: '100%', maxWidth: 420, gap: 18, alignItems: 'center' }}>
        <Mascot mood={mood} size={150} />
        <div className="stack center" style={{ gap: 6, color: '#fff', textAlign: 'center' }}>
          <h1 style={{ color: '#fff', fontSize: 28, margin: 0 }}>Your project courses</h1>
          <p style={{ margin: 0, opacity: 0.88, lineHeight: 1.45 }}>
            Campus One, Registro and Guru are encrypted. Your passphrase opens them on this device; it never leaves it.
          </p>
        </div>

        <motion.form animate={shake} onSubmit={(e) => void submit(e)} className="card stack" style={{ width: '100%', gap: 14 }}>
          {/* Lets the phone's password manager save and fill the passphrase. */}
          <input type="text" name="username" autoComplete="username" value="devlingo" readOnly hidden />
          <label className="stack" style={{ gap: 6 }}>
            <span style={{ fontWeight: 800 }}>Passphrase</span>
            <div style={{ position: 'relative' }}>
              <input
                className="text"
                name="password"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="five groups of five"
                value={passphrase}
                onChange={(e) => {
                  setPassphrase(e.target.value);
                  if (error) {
                    setError(null);
                    setMood('think');
                  }
                }}
                style={{ paddingRight: 64, fontFamily: 'var(--mono)', fontSize: 15 }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'unlock-error' : undefined}
              />
              <button
                type="button"
                className="btn plain"
                onClick={() => setShow((s) => !s)}
                style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', padding: '8px 10px', fontSize: 13 }}
              >
                {show ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>
          <label className="row" style={{ gap: 10, cursor: 'pointer' }}>
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} style={{ width: 20, height: 20, accentColor: 'var(--brand)' }} />
            <span>Remember this device</span>
          </label>
          {error && (
            <p id="unlock-error" role="alert" style={{ margin: 0, color: 'var(--bad)', fontWeight: 700 }}>
              {error}
            </p>
          )}
          <button type="submit" className="btn block" disabled={busy || !passphrase.trim()}>
            {busy ? 'Unlocking…' : 'Unlock'}
          </button>
        </motion.form>

        <button
          type="button"
          className="btn plain"
          style={{ color: '#fff', opacity: 0.9 }}
          onClick={() => {
            setPublicOnly(true);
            onSkip();
          }}
        >
          Continue with the public courses only
        </button>
      </div>
    </div>
  );
}
