import { createPoll } from './polls.js';

const SAMPLES = [
  {
    question: 'Which JavaScript runtime do you reach for first?',
    options: ['Node.js', 'Deno', 'Bun', 'Just the browser'],
  },
  {
    question: 'Tabs or spaces?',
    options: ['Tabs', 'Spaces', 'Whatever the formatter says'],
  },
  {
    question: 'Best time of day to write code?',
    options: ['Early morning', 'Afternoon', 'Late at night'],
  },
];

/** Polls shown on first visit, before anything is saved. */
export function seedPolls() {
  return SAMPLES.map((sample, index) =>
    createPoll(sample, { id: `sample-${index + 1}`, now: 0 }),
  );
}
