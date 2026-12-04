# This or That — Monster Edition

A tiny browser game: two little monsters appear, you pick your favourite, two more show up — and a leaderboard keeps track of the crowd-pleasers.

No image API, no build step, no dependencies: every monster is an SVG drawn on the fly from a numeric seed.

## Features

- **Two images, one choice** — click a card or press <kbd>←</kbd> / <kbd>→</kbd> to vote.
- **Endless matchups** — a new pair slides in after each vote. Monsters that have played the least come first, and the same matchup never appears twice in a row.
- **Smooth animations** — the winner pops, the loser tumbles away, the next pair slides in (disabled when the system asks for reduced motion).
- **Persistent votes** — results are saved in the browser's `localStorage`; corrupted or outdated data is ignored instead of breaking the game.
- **Top 10 leaderboard** — ranked by votes, then win rate, with a reset button.
- **Procedural art** — 16 monsters generated deterministically (body, eyes, horns, mouth, colours, name) by a seeded random generator, so everybody sees the same roster.
- **Accessible** — real buttons, visible focus, keyboard play, live vote announcements.

## Quick start

Requires [Node.js](https://nodejs.org) 20 or newer (only for the local server and the tests — the app itself is plain static files).

```bash
git clone <this-repository-url> this-or-that-game
cd this-or-that-game
npm start
```

Then open <http://localhost:8080>. Use another port with `PORT=3000 npm start` (PowerShell: `$env:PORT=3000; npm start`).

Any static server works too, for example `python -m http.server 8080`. The site uses relative paths only, so it can be hosted as-is on GitHub Pages, including in a sub-folder.

> Opening `index.html` directly from the file system does not work: browsers block ES modules on `file://` URLs.

## Usage

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Vote for the left monster | Click the left card | <kbd>←</kbd> |
| Vote for the right monster | Click the right card | <kbd>→</kbd> |
| Erase all votes | **Reset votes** button | <kbd>Tab</kbd> to the button, then <kbd>Enter</kbd> |

The core logic is plain ES modules and can be reused on its own:

```js
import { createRoster } from './src/monster.js';
import { emptyStats, pickPair, recordVote, leaderboard } from './src/game.js';

const roster = createRoster(16);            // [{ id, name, traits, svg }, ...]
const ids = roster.map((monster) => monster.id);

let stats = emptyStats(ids);                // { m1: { wins: 0, played: 0 }, ... }
const [left, right] = pickPair(ids, stats); // two distinct ids
stats = recordVote(stats, left, right);     // left wins; returns a new object

leaderboard(roster, stats);                 // [{ rank: 1, id, name, wins, played, winRate }]
```

## Project structure

```
.
├── index.html          # Page markup (entry point, served as-is)
├── styles.css          # Layout, theme and animations
├── src/
│   ├── app.js          # DOM wiring: rendering, voting, keyboard, reset
│   ├── game.js         # Pure game logic: pairing, votes, leaderboard
│   ├── monster.js      # Seeded monster generator (traits → SVG)
│   ├── rng.js          # Deterministic random generator + helpers
│   └── storage.js      # Validated load/save of votes in localStorage
├── test/               # node --test suites for everything except app.js
└── scripts/serve.js    # Dependency-free static server for local use
```

## Tests

```bash
npm test
```

Runs the built-in Node.js test runner (`node --test`) — 33 tests covering the random generator, monster generation, pairing rules, vote counting, leaderboard ranking and storage validation. There is nothing to install.

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/2-Intermediate/This-or-That-Game.md) idea bank.
