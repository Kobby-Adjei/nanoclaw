/**
 * What Byte says out loud. A coach line on screen can hold units, symbols and
 * bits of code; spoken, those need words ("µs" is "microseconds"), and a line
 * that is mostly code is better left unspoken than read out symbol by symbol.
 * Pure, so the script that records Byte's voice uses exactly the same text.
 */

/** Words for the units and symbols that appear in coach lines. */
const SAY: Array<[RegExp, string]> = [
  [/\*\*/g, ''],
  [/(\d)\s*µs\b/g, '$1 microseconds'],
  [/(\d)\s*ns\b/g, '$1 nanoseconds'],
  [/(\d)\s*ms\b/g, '$1 milliseconds'],
  [/(\d)\s*kHz\b/g, '$1 kilohertz'],
  [/(\d)\s*Hz\b/g, '$1 hertz'],
  [/(\d)\s*KB\b/g, '$1 kilobytes'],
  [/(\d)\s*MB\b/g, '$1 megabytes'],
  [/(\d)\s*GB\b/g, '$1 gigabytes'],
  // "1 nanoseconds" reads wrong: one of anything is singular.
  [/\b1 (nanosecond|microsecond|millisecond|kilobyte|megabyte|gigabyte)s\b/g, '1 $1'],
  [/\s=\s/g, ' equals '],
  [/(\w) x (\w)/g, '$1 times $2'],
  [/\s\+\s/g, ' plus '],
  [/\s>\s/g, ' is greater than '],
  [/\s<\s/g, ' is less than '],
  [/([a-z])\/([a-z])/g, '$1 or $2'],
  [/(\d)\s*×\s*(\d)/g, '$1 by $2'],
  [/\s×\s/g, ' times '],
  [/(\d)×/g, '$1 times'],
  [/\s÷\s/g, ' divided by '],
  [/\s−\s/g, ' minus '],
  [/→/g, ' to '],
  [/≈/g, 'about '],
  [/\be\.g\.,?/g, 'for example,'],
  [/\bi\.e\.,?/g, 'that is,'],
  [/\bvs\.?\s/g, 'versus '],
  [/&/g, ' and '],
  [/%/g, ' percent'],
  [/\s{2,}/g, ' '],
];

/**
 * Code-looking text: brackets, operators, dotted calls, snake_case. A few of
 * these in a line and it reads badly aloud.
 */
const CODE = /[[\]{}()=<>_\\|^~`#@$]|[A-Za-z_]\.\w|\w\.[A-Za-z_]|\b\w+\(|[*/+]\s*\d|\d\s*[*/+]|"[^"]*"|'[^' ]+'/g;

/** The spoken form of a coach line, or null when it is too much code to say. */
export function speakable(line: string): string | null {
  const plain = line.replace(/\*\*/g, '');
  const code = plain.match(CODE)?.length ?? 0;
  if (code > 1) return null;
  let s = plain;
  for (const [re, to] of SAY) s = s.replace(re, to);
  return s.trim();
}

/** A short stable key for a spoken line: names its recording. */
export function lineKey(spoken: string): string {
  // FNV-1a, 32-bit, as 8 hex digits: plenty for a few hundred lines.
  let h = 0x811c9dc5;
  for (let i = 0; i < spoken.length; i += 1) {
    h ^= spoken.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
