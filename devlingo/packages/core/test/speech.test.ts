import { describe, it, expect } from 'vitest';
import { speakable, lineKey } from '../src/index.js';

describe('what Byte says out loud', () => {
  it('drops the highlight marks and says units as words', () => {
    expect(speakable('RAM takes about **100 ns**.')).toBe('RAM takes about 100 nanoseconds.');
    expect(speakable('L1 answers in about **1 ns**.')).toBe('L1 answers in about 1 nanosecond.');
    expect(speakable('An SSD read takes about 100 µs; a round trip 0.5 ms.')).toBe('An SSD read takes about 100 microseconds; a round trip 0.5 milliseconds.');
    expect(speakable('Recorded at 16 kHz.')).toBe('Recorded at 16 kilohertz.');
  });

  it('says operators as words', () => {
    expect(speakable('Yearly storage = records per day.')).toBe('Yearly storage equals records per day.');
    // A lone x is usually a variable, never "times".
    expect(speakable('It unpacks p into x and y.')).toBe('It unpacks p into x and y.');
    expect(speakable('If W + R > N, reads overlap.')).toBe('If W plus R is greater than N, reads overlap.');
    expect(speakable('Grows 3 × 3 = 9 times.')).toBe('Grows 3 by 3 equals 9 times.');
    expect(speakable('A yes/no answer.')).toBe('A yes or no answer.');
    expect(speakable('99% of calls.')).toBe('99 percent of calls.');
  });

  it('keeps decimals and plain prose speakable', () => {
    expect(speakable('Here 1 × 0.6 + 0 × 0.8.')).not.toBeNull();
    expect(speakable('Size servers for the peak, not the average.')).toBe('Size servers for the peak, not the average.');
  });

  it('refuses lines that are mostly code', () => {
    expect(speakable('s[a:b] takes index a up to b; s[-1] is the last.')).toBeNull();
    expect(speakable('d.get(k, default) gives default; d.pop(k) removes k.')).toBeNull();
  });

  it('keys a spoken line stably and distinctly', () => {
    expect(lineKey('Rank them.')).toBe(lineKey('Rank them.'));
    expect(lineKey('Rank them.')).not.toBe(lineKey('Rank them!'));
    expect(lineKey('Rank them.')).toMatch(/^[0-9a-f]{8}$/);
  });
});
