/** Vibration feedback where supported (Android browsers; iOS Safari ignores it). */

let enabled = true;

export function setHapticsEnabled(on: boolean): void {
  enabled = on;
}

function buzz(pattern: number | number[]): void {
  if (!enabled || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers throw when called outside a gesture; vibration is optional.
  }
}

export const haptic = {
  tap: () => buzz(8),
  correct: () => buzz(18),
  wrong: () => buzz([40, 50, 40]),
  success: () => buzz([20, 40, 20, 40, 60]),
};
