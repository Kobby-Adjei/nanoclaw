import { describe, it, expect } from 'vitest';
import {
  Rating,
  createCard,
  reviewCard,
  retrievability,
  intervalForRetention,
  cardStrength,
  ratingFromOutcome,
  fuzzInterval,
  DEFAULT_FSRS_CONFIG,
} from '../src/srs/fsrs.js';
import { createRng } from '../src/util/random.js';

const NOW = new Date('2026-01-01T12:00:00.000Z');
const rng = () => createRng(42);
const noFuzz = { ...DEFAULT_FSRS_CONFIG, enableFuzz: false };

/** Advance a date by whole days. */
const plusDays = (date: Date, days: number) =>
  new Date(date.getTime() + days * 86_400_000);

describe('forgetting curve', () => {
  it('is 1.0 at the moment of review', () => {
    expect(retrievability(0, 10)).toBeCloseTo(1, 10);
  });

  it('is exactly 0.9 after S days, which is what makes stability interpretable', () => {
    for (const stability of [1, 5, 21, 365]) {
      expect(retrievability(stability, stability)).toBeCloseTo(0.9, 10);
    }
  });

  it('decays monotonically', () => {
    let previous = 1;
    for (const t of [1, 2, 5, 10, 50, 200]) {
      const r = retrievability(t, 10);
      expect(r).toBeLessThan(previous);
      previous = r;
    }
  });

  it('inverts: the interval for 90% retention equals stability', () => {
    expect(intervalForRetention(17, 0.9)).toBeCloseTo(17, 8);
  });

  it('gives shorter intervals for higher retention targets', () => {
    const at95 = intervalForRetention(100, 0.95);
    const at90 = intervalForRetention(100, 0.9);
    const at80 = intervalForRetention(100, 0.8);
    expect(at95).toBeLessThan(at90);
    expect(at90).toBeLessThan(at80);
  });
});

describe('first review of a new card', () => {
  it('assigns the published initial stability per rating', () => {
    // S_0(G) = w[G-1]
    const expected = [0.40255, 1.18385, 3.173, 15.69105];
    for (const rating of [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy]) {
      const { card } = reviewCard(createCard('c', NOW), rating, NOW, rng(), noFuzz);
      expect(card.stability).toBeCloseTo(expected[rating - 1]!, 6);
    }
  });

  it('assigns difficulty that decreases as the rating improves', () => {
    const difficulties = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy].map(
      (rating) => reviewCard(createCard('c', NOW), rating, NOW, rng(), noFuzz).card.difficulty,
    );
    for (let i = 1; i < difficulties.length; i += 1) {
      expect(difficulties[i]!).toBeLessThan(difficulties[i - 1]!);
    }
  });

  it('keeps difficulty inside 1..10 for every rating', () => {
    for (const rating of [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy]) {
      const { card } = reviewCard(createCard('c', NOW), rating, NOW, rng(), noFuzz);
      expect(card.difficulty).toBeGreaterThanOrEqual(1);
      expect(card.difficulty).toBeLessThanOrEqual(10);
    }
  });

  it('sends Again back within the session rather than scheduling a day out', () => {
    const { card, intervalDays } = reviewCard(createCard('c', NOW), Rating.Again, NOW, rng(), noFuzz);
    expect(intervalDays).toBeLessThan(1 / 24);
    expect(card.phase).toBe('learning');
  });
});

describe('subsequent reviews', () => {
  /** Drive a card to a settled review state. */
  function matureCard() {
    let state = reviewCard(createCard('c', NOW), Rating.Good, NOW, rng(), noFuzz).card;
    let at = NOW;
    for (let i = 0; i < 3; i += 1) {
      at = plusDays(at, Math.max(1, Math.round(state.stability)));
      state = reviewCard(state, Rating.Good, at, rng(), noFuzz).card;
    }
    return { card: state, at };
  }

  it('grows stability on every successful recall', () => {
    let { card, at } = matureCard();
    for (let i = 0; i < 4; i += 1) {
      const before = card.stability;
      at = plusDays(at, Math.round(before));
      card = reviewCard(card, Rating.Good, at, rng(), noFuzz).card;
      expect(card.stability).toBeGreaterThan(before);
    }
  });

  it('orders stability gain by rating: Easy > Good > Hard', () => {
    const { card, at } = matureCard();
    const next = plusDays(at, Math.round(card.stability));
    const hard = reviewCard(card, Rating.Hard, next, rng(), noFuzz).card.stability;
    const good = reviewCard(card, Rating.Good, next, rng(), noFuzz).card.stability;
    const easy = reviewCard(card, Rating.Easy, next, rng(), noFuzz).card.stability;
    expect(hard).toBeLessThan(good);
    expect(good).toBeLessThan(easy);
  });

  it('never increases stability on a lapse', () => {
    const { card, at } = matureCard();
    const next = plusDays(at, Math.round(card.stability));
    const lapsed = reviewCard(card, Rating.Again, next, rng(), noFuzz).card;
    expect(lapsed.stability).toBeLessThanOrEqual(card.stability);
    expect(lapsed.phase).toBe('relearning');
    expect(lapsed.lapses).toBe(1);
  });

  it('rewards recall at low retrievability more than recall at high retrievability', () => {
    // Remembering something you were about to forget is worth more.
    const { card, at } = matureCard();
    const early = reviewCard(card, Rating.Good, plusDays(at, 1), rng(), noFuzz).card.stability;
    const late = reviewCard(
      card,
      Rating.Good,
      plusDays(at, Math.round(card.stability * 2)),
      rng(),
      noFuzz,
    ).card.stability;
    expect(late).toBeGreaterThan(early);
  });

  it('treats a same-day repeat as a short-term step, not a full interval', () => {
    const first = reviewCard(createCard('c', NOW), Rating.Good, NOW, rng(), noFuzz).card;
    const sameDay = new Date(NOW.getTime() + 60_000);
    const second = reviewCard(first, Rating.Good, sameDay, rng(), noFuzz);
    // Short-term stability stays in the same ballpark rather than multiplying up.
    expect(second.card.stability).toBeLessThan(first.stability * 3);
  });

  it('counts a lapse during initial learning as a lapse only once in review', () => {
    const learning = reviewCard(createCard('c', NOW), Rating.Good, NOW, rng(), noFuzz).card;
    // Still in 'review' phase after one Good; an Again now is a genuine lapse.
    const lapsed = reviewCard(learning, Rating.Again, plusDays(NOW, 3), rng(), noFuzz).card;
    expect(lapsed.lapses).toBe(1);
  });

  it('increments reps every time', () => {
    let card = createCard('c', NOW);
    for (let i = 1; i <= 5; i += 1) {
      card = reviewCard(card, Rating.Good, plusDays(NOW, i * 10), rng(), noFuzz).card;
      expect(card.reps).toBe(i);
    }
  });

  it('reports retrievability at review time', () => {
    const card = reviewCard(createCard('c', NOW), Rating.Good, NOW, rng(), noFuzz).card;
    const outcome = reviewCard(card, Rating.Good, plusDays(NOW, Math.round(card.stability)), rng(), noFuzz);
    // Reviewed at exactly S days out, so recall probability should be ~0.9.
    expect(outcome.retrievabilityAtReview).toBeCloseTo(0.9, 2);
  });
});

describe('interval scheduling', () => {
  it('respects the maximum interval cap', () => {
    const config = { ...noFuzz, maximumInterval: 30 };
    let card = createCard('c', NOW);
    let at = NOW;
    for (let i = 0; i < 20; i += 1) {
      const result = reviewCard(card, Rating.Easy, at, rng(), config);
      card = result.card;
      expect(result.intervalDays).toBeLessThanOrEqual(30);
      at = plusDays(at, result.intervalDays);
    }
  });

  it('never schedules a review-phase card less than a day out', () => {
    const card = reviewCard(createCard('c', NOW), Rating.Good, NOW, rng(), noFuzz);
    expect(card.intervalDays).toBeGreaterThanOrEqual(1);
  });

  it('fuzz leaves short intervals alone and spreads long ones', () => {
    expect(fuzzInterval(2, 365, rng())).toBe(2);
    const fuzzed = new Set<number>();
    for (let seed = 0; seed < 50; seed += 1) {
      fuzzed.add(fuzzInterval(100, 365, createRng(seed)));
    }
    expect(fuzzed.size).toBeGreaterThan(1);
    for (const value of fuzzed) {
      expect(Math.abs(value - 100)).toBeLessThanOrEqual(12);
    }
  });

  it('fuzz stays within the maximum interval', () => {
    for (let seed = 0; seed < 25; seed += 1) {
      expect(fuzzInterval(300, 310, createRng(seed))).toBeLessThanOrEqual(310);
    }
  });
});

describe('cardStrength', () => {
  it('reads 0 for a card never seen', () => {
    expect(cardStrength(createCard('c', NOW), NOW)).toBe(0);
  });

  it('reads near 1 immediately after a review and decays after', () => {
    const card = reviewCard(createCard('c', NOW), Rating.Good, NOW, rng(), noFuzz).card;
    expect(cardStrength(card, NOW)).toBeCloseTo(1, 6);
    expect(cardStrength(card, plusDays(NOW, 30))).toBeLessThan(0.6);
  });
});

describe('ratingFromOutcome', () => {
  const base = { correct: true, credit: 1, usedHint: false, responseMs: 5000, expectedMs: 5000 };

  it('maps a wrong answer to Again', () => {
    expect(ratingFromOutcome({ ...base, correct: false })).toBe(Rating.Again);
  });

  it('maps a hinted answer to Hard even when correct', () => {
    expect(ratingFromOutcome({ ...base, usedHint: true })).toBe(Rating.Hard);
  });

  it('maps partial credit to Hard', () => {
    expect(ratingFromOutcome({ ...base, credit: 0.5 })).toBe(Rating.Hard);
  });

  it('maps a fast clean answer to Easy', () => {
    expect(ratingFromOutcome({ ...base, responseMs: 1000 })).toBe(Rating.Easy);
  });

  it('maps a slow but correct answer to Hard, since retrieval was effortful', () => {
    expect(ratingFromOutcome({ ...base, responseMs: 20000 })).toBe(Rating.Hard);
  });

  it('maps a normal correct answer to Good', () => {
    expect(ratingFromOutcome(base)).toBe(Rating.Good);
  });
});

describe('long-run behaviour', () => {
  it('a consistently-known card reaches month-plus intervals within ~8 reviews', () => {
    let card = createCard('c', NOW);
    let at = NOW;
    let interval = 0;
    for (let i = 0; i < 8; i += 1) {
      const result = reviewCard(card, Rating.Good, at, rng(), noFuzz);
      card = result.card;
      interval = result.intervalDays;
      at = plusDays(at, interval);
    }
    expect(interval).toBeGreaterThan(30);
  });

  it('a repeatedly failed card stays short and difficulty climbs', () => {
    let card = reviewCard(createCard('c', NOW), Rating.Good, NOW, rng(), noFuzz).card;
    let at = plusDays(NOW, 3);
    const firstDifficulty = card.difficulty;
    for (let i = 0; i < 5; i += 1) {
      const result = reviewCard(card, Rating.Again, at, rng(), noFuzz);
      card = result.card;
      at = plusDays(at, 1);
      expect(result.intervalDays).toBeLessThan(1);
    }
    expect(card.difficulty).toBeGreaterThan(firstDifficulty);
    expect(card.difficulty).toBeLessThanOrEqual(10);
  });

  it('is deterministic for a fixed seed', () => {
    const run = () => {
      let card = createCard('c', NOW);
      let at = NOW;
      const intervals: number[] = [];
      for (let i = 0; i < 6; i += 1) {
        const result = reviewCard(card, Rating.Good, at, createRng(7));
        card = result.card;
        intervals.push(result.intervalDays);
        at = plusDays(at, result.intervalDays);
      }
      return intervals;
    };
    expect(run()).toEqual(run());
  });
});
