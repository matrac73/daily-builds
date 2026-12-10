# Voting App

A tiny, no-build polling app: sign in with a name, vote once per poll, and the results appear the moment you vote.

## Features

- **Vote on polls** – every poll lists its options as buttons; one click casts your vote.
- **Results after voting** – once you have voted you see every option's vote count, percentage and the current leader. Percentages are whole numbers that always add up to 100.
- **One vote per person** – you must sign in with a name to vote, and each name gets a single vote per poll (`Ada` and `ada` are the same voter). You can change your vote at any time.
- **Create your own polls** – a question plus 2 to 8 options; you can delete the polls you created.
- **Persistent** – polls, votes and your session are saved in the browser's `localStorage` and synced across open tabs.
- **No build step, no dependencies** – plain HTML, CSS and ES modules. Light and dark themes, keyboard friendly.

> **About sign-in:** it is a local, name-only identity that keeps votes honest between people sharing a browser. There is no server and no password, so it is not real authentication.

## Quick start

ES modules need to be served over HTTP (opening `index.html` from disk will not work). From the repository root, use any static server:

```bash
npx serve .
# or
python -m http.server 8000
```

Then open the URL printed by the server (for example <http://localhost:8000>).

The app only uses relative paths, so it also works as-is on GitHub Pages or in any sub-folder.

## Usage

1. Type a name in the top-right field and press **Sign in**.
2. Click an option in any poll to vote. The poll flips to its results, with your choice marked **Your vote**.
3. Click **Change my vote** to take your vote back and pick again.
4. Fill in **Start a poll** (one option per line) and press **Create poll** to add your own.
5. **Sign out** and sign in under another name to vote as someone else.

To start over with the sample polls, clear the site's data, or run this in the browser console:

```js
localStorage.removeItem('voting-app:v1');
```

The poll logic is plain JavaScript and can be used on its own:

```js
import { createPoll, castVote, tally } from './src/polls.js';

let poll = createPoll({ question: 'Tabs or spaces?', options: ['Tabs', 'Spaces'] });
poll = castVote(poll, 'Ada', 'o1');
poll = castVote(poll, 'Grace', 'o2');
poll = castVote(poll, 'Ada', 'o2'); // Ada changes her mind: still one vote

tally(poll);
// { total: 2, results: [
//   { id: 'o1', label: 'Tabs',   votes: 0, percent: 0,   leading: false },
//   { id: 'o2', label: 'Spaces', votes: 2, percent: 100, leading: true } ] }
```

## Project structure

```
index.html        Page markup
styles.css        Styles (light and dark themes)
src/
  polls.js        Pure poll logic: create, vote, retract, tally
  store.js        JSON persistence on top of a Web Storage object
  seed.js         Sample polls shown on first visit
  app.js          DOM rendering and event handling
test/
  polls.test.js   Tests for the poll logic
  store.test.js   Tests for persistence and seeding
```

## Tests

The core logic is covered by the built-in Node.js test runner (Node 20 or newer, no install needed):

```bash
npm test
```

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/2-Intermediate/Voting-App.md) idea bank.
