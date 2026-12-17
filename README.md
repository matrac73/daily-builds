# FlashCards

A multiple-choice flashcards quiz for JavaScript fundamentals, built with vanilla Web Components and no build step.

## Features

- **One random card at a time**, drawn from a shuffled deck: every card is shown once before the deck is reshuffled, and never twice in a row.
- **Four lettered answers (A–D)** per card. The wrong ones are borrowed at random from other cards, preferably of the same category so they stay plausible.
- **Instant feedback**: a congratulations message on a correct answer, an error pointing to the right letter otherwise. A card can only be answered once.
- **Next question** button to move on (answering is optional, so cards can be skipped).
- **Results** dialog with the tallies of correct and incorrect answers and the accuracy, plus a **Reset** button.
- **Shuffle** button to re-randomize the deck and start a new pass.
- **More info** flips the card in 3D to reveal the answer and an explanation. It unlocks once the card is answered, so it cannot give the answer away.
- **Keyboard shortcuts**: `A`–`D` to answer, `N` for the next question.
- Light and dark themes following the system preference, responsive layout, reduced-motion support, and results that never rely on colour alone.
- 27 built-in cards across four categories: array methods, keywords and operators, the `typeof` operator, and core concepts.

## Quick start

The app is plain HTML, CSS and ES modules. ES modules need to be served over HTTP, so start any static server from the repository root:

```sh
git clone <repository-url> flashcards
cd flashcards
npx serve .
```

Then open the URL it prints (usually <http://localhost:3000>). Any other static server works just as well, for example:

```sh
python -m http.server 8000
```

There is nothing to install and nothing to build. All paths are relative, so the folder can be hosted as-is on GitHub Pages, including in a sub-folder.

## Usage

1. Read the question and click one of the four answers, or press its letter.
2. The card shows whether you were right and highlights the correct answer.
3. Click **More info** to flip the card and read the explanation, then **Back to question**.
4. Click **Next question** (or press `N`) for another card.
5. Click **Results** at any time to see your tallies. **Reset** clears them.
6. Click **Shuffle** to re-randomize the deck.

### Writing your own deck

The knowledge base is a plain JavaScript object in [`src/deck.js`](./src/deck.js). Edit it or replace it to study anything else:

```js
export const deck = {
  title: 'Capital cities',
  cards: [
    {
      id: 'fr',
      category: 'Europe',
      question: 'What is the capital of France?',
      answer: 'Paris',
      info: 'Paris has been the capital of France since the 10th century.',
    },
    // …at least four cards with distinct answers
  ],
};
```

You only ever write the correct answer: the three wrong ones come from other cards. Wrap text in backticks to render it as inline code. Running `npm test` checks that a deck is well formed.

### Using the quiz engine on its own

The logic in [`src/quiz.js`](./src/quiz.js) has no dependency on the DOM:

```js
import { QuizSession } from './src/quiz.js';
import { deck } from './src/deck.js';

const session = new QuizSession(deck.cards);

session.card.question; // the question of the current card
session.choices;       // [{ letter: 'A', text: '…', correct: false }, …]
session.answer(2);     // true or false; null if the card was already answered
session.tally;         // { correct: 1, incorrect: 0 }
session.next();        // deal the next card
session.shuffle();     // re-randomize the deck
session.reset();       // clear the tallies
```

Pass `{ random }` as a second argument to inject a seeded random source, and `{ choiceCount }` to offer between 2 and 8 answers.

## Project structure

```
index.html                    Entry point
styles.css                    Page styles and design tokens (light and dark)
src/
  deck.js                     The knowledge base
  quiz.js                     Quiz engine: shuffle, answer choices, session and tallies
  text.js                     Inline-code parsing for deck text
  components/
    flashcards-app.js         <flashcards-app>: owns the session, toolbar, shortcuts
    flash-card.js             <flash-card>: the two-sided card
    results-dialog.js         <results-dialog>: tallies and reset
    shared-styles.js          Stylesheet adopted by every shadow root
tests/                        Unit tests (node:test)
```

The components are presentational and communicate through properties and custom events (`answer`, `next`, `reset`). Deck text is always inserted as text nodes, never as HTML.

## Tests

The quiz engine, the deck and the text parsing are covered with Node's built-in test runner. Node 20 or later is required, and there are no dependencies:

```sh
npm test
```

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/2-Intermediate/FlashCards-App.md) idea bank.
