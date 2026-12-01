import { lineKey, speakable } from '@devlingo/core';
import { VOICE_CLIPS } from './voiceClips';
import { playVoice, prefetchVoice, soundEnabled, stopVoice } from './sound';

/**
 * Byte reads his lines out loud, in his studio voice only. A line with no
 * recording stays silent: the device's own voice sounds robotic next to his,
 * and private courses are never recorded, so they stay quiet too.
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
 * Say a line, if it has a studio recording (`studio` is false for private
 * courses, which are never recorded). Byte always finishes his sentence: a
 * line that arrives while he is talking waits its turn (only the latest one
 * waits), and a question with nothing to say leaves him be.
 */
export function say(line: string, opts: { say?: string; studio: boolean }): void {
  if (!voiceOn || !soundEnabled() || !opts.studio) return;
  const clip = spoken(line, opts.say)?.clip;
  if (!clip) return;
  if (talking) { waiting = clip; return; }
  speak(clip);
}

let talking = false;
let waiting: string | null = null;

function speak(clip: string): void {
  talking = true;
  const mine = ++turn;
  const next = () => {
    if (mine !== turn) return; // Hushed, or a newer line already took over.
    talking = false;
    const w = waiting;
    waiting = null;
    if (w) speak(w);
  };
  void playVoice(clip, () => mine === turn, next).then((ok) => { if (!ok) next(); });
}

/** Stop talking: a new line, a closed lesson, or sound switched off. */
export function hush(): void {
  turn += 1;
  talking = false;
  waiting = null;
  stopVoice();
}
