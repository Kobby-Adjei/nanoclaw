import { lineKey, speakable } from '@devlingo/core';
import { VOICE_CLIPS } from './voiceClips';
import { playVoice, prefetchVoice, soundEnabled, stopVoice } from './sound';

/**
 * Byte reads his lines out loud. A line from a public course that has a studio
 * recording plays that recording; anything else (nudges, and every line of a
 * private course, which never becomes an audio file) is read by the device's
 * own voice. Saying a new line cuts off the one before, like a person would.
 */

let voiceOn = true;
let turn = 0;

export function setVoiceEnabled(on: boolean): void {
  voiceOn = on;
  if (!on) hush();
}

/** What Byte would say for this line, and the recording for it if there is one. */
export function spoken(line: string, say?: string): { text: string; clip: string | null } | null {
  const text = say ?? speakable(line);
  if (!text) return null;
  const key = lineKey(text);
  return { text, clip: VOICE_CLIPS.has(key) ? key : null };
}

/** Load a lesson's recorded lines ahead of time. */
export function prefetchLines(lines: Array<{ line: string; say?: string }>): void {
  if (!voiceOn || !soundEnabled()) return;
  prefetchVoice(lines.map((l) => spoken(l.line, l.say)?.clip).filter((k): k is string => Boolean(k)));
}

/**
 * Say a line. `studio` is false for private courses, so their words only ever
 * go to the device's own speech, never to a recording.
 */
export function say(line: string, opts: { say?: string; studio: boolean }): void {
  if (!voiceOn || !soundEnabled()) return;
  const s = spoken(line, opts.say);
  hush();
  if (!s) return;
  const mine = ++turn;
  const current = () => mine === turn;
  if (opts.studio && s.clip) {
    void playVoice(s.clip, current).then((ok) => {
      if (!ok && current()) deviceSay(s.text);
    });
    return;
  }
  deviceSay(s.text);
}

/** Stop talking: a new line, a closed lesson, or sound switched off. */
export function hush(): void {
  turn += 1;
  stopVoice();
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

// ---- The device's own voice --------------------------------------------------

let chosen: SpeechSynthesisVoice | null | undefined;

/** The best English voice this device has: enhanced and natural ones first. */
function pickVoice(): SpeechSynthesisVoice | null {
  if (chosen !== undefined) return chosen;
  if (typeof speechSynthesis === 'undefined') return (chosen = null);
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (!voices.length) return null; // Not loaded yet; try again next time.
  const score = (v: SpeechSynthesisVoice) =>
    (/premium|enhanced|natural|neural/i.test(v.name) ? 8 : 0) +
    (/^en[-_]us/i.test(v.lang) ? 3 : 0) +
    (/samantha|ava|alex|google us english|aria|jenny|guy/i.test(v.name) ? 2 : 0) +
    (v.localService ? 1 : 0);
  chosen = voices.sort((a, b) => score(b) - score(a))[0] ?? null;
  return chosen;
}

function deviceSay(text: string): void {
  if (typeof speechSynthesis === 'undefined') return;
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
  // A touch quicker and brighter than the default: a friendly coach, not a newsreader.
  u.rate = 1.04;
  u.pitch = 1.1;
  speechSynthesis.speak(u);
}

/**
 * iPhones only let a page speak after a tap has spoken once. Called on the
 * first tap anywhere, with a silent line, so later lines can start on their own.
 */
export function unlockVoice(): void {
  if (typeof speechSynthesis === 'undefined') return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  speechSynthesis.speak(u);
  speechSynthesis.getVoices();
}
