import confetti from 'canvas-confetti';

const COLORS = ['#58cc02', '#1cb0f6', '#ffc800', '#ff4b4b', '#ce82ff', '#ff9600'];

/** Two side cannons firing inward, then a top shower -- the lesson-complete burst. */
export function celebrate(): void {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const base = { colors: COLORS, ticks: 220, gravity: 1.1, scalar: 1.05, disableForReducedMotion: true };
  void confetti({ ...base, particleCount: 70, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, startVelocity: 58 });
  void confetti({ ...base, particleCount: 70, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, startVelocity: 58 });
  window.setTimeout(() => {
    void confetti({ ...base, particleCount: 90, spread: 120, origin: { x: 0.5, y: 0.1 }, startVelocity: 30 });
  }, 260);
}

/** A small pop from a point, for chests and quest claims. */
export function burst(x: number, y: number): void {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  void confetti({
    colors: COLORS,
    particleCount: 40,
    spread: 70,
    startVelocity: 28,
    ticks: 120,
    origin: { x: x / window.innerWidth, y: y / window.innerHeight },
    disableForReducedMotion: true,
  });
}
