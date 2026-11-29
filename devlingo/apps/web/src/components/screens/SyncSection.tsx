import { useState, type ReactElement } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../state/AppState';
import { isPlausibleCode, newSyncCode, syncCode, turnOff, useSyncStatus } from '../../lib/sync';
import { Icon } from '../ui/Icon';
import { Sheet } from '../ui/primitives';
import { sfx } from '../../lib/sound';
import { haptic } from '../../lib/haptics';

function ago(iso: string | null): string {
  if (!iso) return 'not yet';
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString();
}

/**
 * Back up progress and carry it between devices with a sync code: no account,
 * and progress is encrypted on the device before it is uploaded.
 */
export function SyncSection(): ReactElement {
  const { startSync, syncNow } = useApp();
  const status = useSyncStatus();
  const [mode, setMode] = useState<'idle' | 'enter'>('idle');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null); // a code just created, shown once prominently
  const [showCode, setShowCode] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const [copied, setCopied] = useState(false);

  const connect = async (code: string, created: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await startSync(code);
      sfx.unlock();
      haptic.success();
      if (created) setFresh(code);
      setMode('idle');
      setTyped('');
    } catch (e) {
      sfx.wrong();
      haptic.wrong();
      setError(e instanceof Error && e.message !== 'offline' ? e.message : "Couldn't reach the sync server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setShowCode(true);
    }
  };

  const codeBox = (code: string) => (
    <div className="card row" style={{ gap: 10, justifyContent: 'space-between', background: 'var(--surface-2)' }}>
      <code style={{ fontFamily: 'var(--mono)', fontSize: 15, fontWeight: 700, overflowWrap: 'break-word' }}>{code}</code>
      <button type="button" className="btn ghost" style={{ minHeight: 40, padding: '0 14px', flex: 'none' }} onClick={() => void copy(code)}>
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );

  if (!status.on) {
    return (
      <div className="stack" style={{ gap: 10 }}>
        {mode === 'idle' ? (
          <>
            <button type="button" className="btn block" disabled={busy} onClick={() => void connect(newSyncCode(), true)}>
              {busy ? 'Turning on…' : 'Turn on sync'}
            </button>
            <button type="button" className="btn ghost block" onClick={() => setMode('enter')}>
              I have a sync code
            </button>
          </>
        ) : (
          <form
            className="stack"
            style={{ gap: 10 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!isPlausibleCode(typed)) {
                setError('That doesn’t look like a sync code. It has five groups of five letters and numbers.');
                return;
              }
              void connect(typed, false);
            }}
          >
            <input
              className="text"
              aria-label="Sync code"
              placeholder="Sync code from your other device"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                setError(null);
              }}
              style={{ fontFamily: 'var(--mono)', fontSize: 15 }}
            />
            <button type="submit" className="btn block" disabled={busy || !typed.trim()}>
              {busy ? 'Connecting…' : 'Connect'}
            </button>
            <button type="button" className="btn plain block" onClick={() => setMode('idle')}>
              Cancel
            </button>
          </form>
        )}
        {error && (
          <p role="alert" style={{ color: 'var(--bad)', fontWeight: 700, fontSize: 14, margin: 0 }}>
            {error}
          </p>
        )}
      </div>
    );
  }

  const code = syncCode();
  const line =
    status.state === 'syncing' ? 'Syncing…'
    : status.state === 'offline' ? `Offline. Last synced ${ago(status.lastSyncedAt)}; it will catch up when you're back.`
    : status.state === 'error' ? status.message ?? 'Sync failed.'
    : `Synced ${ago(status.lastSyncedAt)}`;

  return (
    <div className="stack" style={{ gap: 10 }}>
      {fresh && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="stack" style={{ gap: 8 }}>
          <p style={{ margin: 0, fontWeight: 800 }}>Your sync code. Save it in your password manager:</p>
          {codeBox(fresh)}
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>
            On another device, open Profile, tap “I have a sync code”, and enter it. Anyone with this code can see your progress, so keep it private.
          </p>
        </motion.div>
      )}
      <div className="row" style={{ gap: 10 }}>
        <Icon name={status.state === 'error' ? 'x' : 'check'} size={20} color={status.state === 'error' ? 'var(--bad)' : 'var(--ok)'} />
        <span style={{ fontWeight: 700, color: status.state === 'error' ? 'var(--bad)' : undefined }}>{line}</span>
      </div>
      <div className="row" style={{ gap: 10 }}>
        <button type="button" className="btn ghost" style={{ flex: 1 }} disabled={status.state === 'syncing'} onClick={() => void syncNow()}>
          Sync now
        </button>
        {!fresh && (
          <button type="button" className="btn ghost" style={{ flex: 1 }} onClick={() => setShowCode((v) => !v)}>
            {showCode ? 'Hide code' : 'Show code'}
          </button>
        )}
      </div>
      {showCode && !fresh && code && codeBox(code)}
      <button type="button" className="btn plain block" onClick={() => setConfirmOff(true)}>
        Turn off sync on this device
      </button>

      <Sheet open={confirmOff} onClose={() => setConfirmOff(false)} label="Turn off sync?">
        <div className="stack" style={{ gap: 12 }}>
          <h2 style={{ margin: 0 }}>Turn off sync?</h2>
          <p className="muted" style={{ margin: 0 }}>Progress on this device stays. You can also delete the cloud copy, which stops it syncing everywhere.</p>
          <button
            type="button"
            className="btn block"
            onClick={() => {
              void turnOff(false);
              setFresh(null);
              setConfirmOff(false);
            }}
          >
            Turn off here, keep the cloud copy
          </button>
          <button
            type="button"
            className="btn red block"
            onClick={() => {
              void turnOff(true);
              setFresh(null);
              setConfirmOff(false);
            }}
          >
            Turn off and delete the cloud copy
          </button>
          <button type="button" className="btn plain block" onClick={() => setConfirmOff(false)}>
            Cancel
          </button>
        </div>
      </Sheet>
    </div>
  );
}
