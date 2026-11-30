import confetti from 'canvas-confetti';

// Brand palette: violet, magenta, mint, amber, sky.
const COLORS = ['#7b5cff', '#b44dff', '#10c98a', '#ffbe2e', '#2ea8ff', '#ff7a1a'];
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Side cannons, a star shower from the top, then a final pop. */
export function celebrate(): void {
  if (reduced()) return;
  const base = { colors: COLORS, ticks: 240, gravity: 1.05, scalar: 1.05, disableForReducedMotion: true };
  void confetti({ ...base, particleCount: 70, angle: 60, spread: 62, origin: { x: 0, y: 0.78 }, startVelocity: 60 });
  void confetti({ ...base, particleCount: 70, angle: 120, spread: 62, origin: { x: 1, y: 0.78 }, startVelocity: 60 });
  window.setTimeout(() => {
    void confetti({ ...base, particleCount: 60, spread: 130, origin: { x: 0.5, y: 0.05 }, startVelocity: 28, shapes: ['star'], scalar: 1.3 });
  }, 280);
  window.setTimeout(() => {
    void confetti({ ...base, particleCount: 40, spread: 360, origin: { x: 0.5, y: 0.35 }, startVelocity: 22, shapes: ['circle'], scalar: 0.8 });
  }, 620);
}

/** A small star pop from a point, for chests and quest claims. */
export function burst(x: number, y: number): void {
  if (reduced()) return;
  void confetti({
    colors: COLORS,
    particleCount: 46,
    spread: 80,
    startVelocity: 30,
    ticks: 130,
    shapes: ['star', 'circle'],
    origin: { x: x / window.innerWidth, y: y / window.innerHeight },
    disableForReducedMotion: true,
  });
}

/** A small, tight sparkle at a point: a node settling, not a celebration. */
export function sparkle(x: number, y: number): void {
  if (reduced()) return;
  void confetti({
    colors: COLORS,
    particleCount: 14,
    spread: 360,
    startVelocity: 9,
    gravity: 0.35,
    decay: 0.88,
    scalar: 0.7,
    ticks: 55,
    shapes: ['star'],
    origin: { x: x / window.innerWidth, y: y / window.innerHeight },
    disableForReducedMotion: true,
  });
}

/** Sweep away any confetti still falling, e.g. when leaving a celebration. */
export function clearConfetti(): void {
  confetti.reset();
}

