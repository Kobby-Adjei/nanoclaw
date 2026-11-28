/**
 * Haptics that work on both phone platforms.
 *
 * Android: the Vibration API, with distinct patterns per moment.
 *
 * iPhone: Safari does not implement navigator.vibrate at all. Since iOS 18,
 * though, toggling a native switch control (<input type="checkbox" switch>)
 * plays the system's selection haptic. We keep one hidden switch and click
 * its label to fire a tick. Only ticks are available, so a "pattern" on iOS is
 * a short sequence of ticks; Safari may drop ticks that fire long after the
 * user's tap, which is why the first tick of every pattern is immediate.
 */

let enabled = true;

export function setHapticsEnabled(on: boolean): void {
  enabled = on;
}

const isIOS =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator && !isIOS;

let iosLabel: HTMLLabelElement | null = null;

function iosTick(): void {
  if (typeof document === 'undefined') return;
  if (!iosLabel) {
    iosLabel = document.createElement('label');
    iosLabel.setAttribute('aria-hidden', 'true');
    iosLabel.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    iosLabel.appendChild(input);
    document.body.appendChild(iosLabel);
  }
  iosLabel.click();
}

/**
 * Play a pattern given as [buzz, pause, buzz, ...] in ms (the Vibration API
 * format). On iOS each buzz becomes one tick at the same offset.
 */
function play(pattern: number[]): void {
  if (!enabled) return;
  try {
    if (canVibrate) {
      navigator.vibrate(pattern);
      return;
    }
    if (isIOS) {
      let at = 0;
      pattern.forEach((ms, i) => {
        if (i % 2 === 0) {
          if (at === 0) iosTick();
          else window.setTimeout(iosTick, at);
        }
        at += ms;
      });
    }
  } catch {
    // Haptics are a garnish; never let them throw into the app.
  }
}

export const haptic = {
  /** Selecting a tile or option: the lightest possible tick. */
  tap: () => play([8]),
  /** Correct: a crisp double pulse. */
  correct: () => play([14, 60, 22]),
  /** Wrong: three rough buzzes. */
  wrong: () => play([45, 40, 45, 40, 45]),
  /** Run milestone: an accelerating flutter. */
  combo: () => play([12, 50, 12, 35, 12, 25, 30]),
  /** Lesson complete: a rolling celebration. */
  success: () => play([20, 60, 20, 60, 20, 90, 70]),
  /** Reward claimed. */
  reward: () => play([10, 30, 10, 30, 40]),
};
