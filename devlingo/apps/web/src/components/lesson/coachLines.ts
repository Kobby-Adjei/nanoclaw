import type { Exercise } from '@devlingo/core';

/**
 * Byte's fixed lines. Kept in one place because the recording script reads
 * them too: what is shown and what is heard must be the same words.
 */

/** What Byte says on an ordinary question: how to answer it. */
export const KIND_LINE: Record<Exercise['kind'], string> = {
  choice: 'Pick the best answer.',
  multi_choice: 'Pick **every** one that fits.',
  true_false: 'True or false?',
  match_pairs: 'Match each pair.',
  order_lines: 'Put these in order.',
  rank: 'Rank them.',
  assemble: 'Build the answer from the tiles.',
  fill_blank: 'Fill in the blanks.',
  hotspot: 'Find the line with the bug.',
  predict_output: 'What does this print?',
  code_write: 'Write it, then run it.',
  numeric: 'Work it out.',
  design_build: 'Pick the parts this design needs.',
  explain: 'Answer it the way you would in an interview.',
};

/** Said when a question that was missed comes back round. */
export const COMEBACK = 'This one tripped you up earlier. You know it now.';
/** The first question after a new idea, with the pointer gone. */
export const YOUR_TURN = 'Your turn. **No help** this time.';
/** Right after a miss was put right. */
export const THERE_YOU_GO = "There you go. That's the idea.";
/** A second miss: the answer is on screen. */
export const HOW_IT_WORKS = "Here's how it works. It will come back round.";
/** The nudge when a question has none of its own. */
export const NOT_QUITE = 'Not quite. Have another look.';

/** Every fixed line, for recording. */
export const FIXED_LINES: string[] = [...Object.values(KIND_LINE), COMEBACK, YOUR_TURN, THERE_YOU_GO, HOW_IT_WORKS, NOT_QUITE];
