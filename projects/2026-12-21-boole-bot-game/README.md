# Boole Bots

**A browser arena where four bots battle with Boolean logic: every collision is a tiny truth-table lesson.**

Give each bot a name, a Boolean value (`0` or `1`), an operation (`AND`, `OR`, `XOR`, `NOR`, `NOT`), a speed and a starting direction, then press **Battle!** Bots move around the arena and bounce off the walls. When two bots collide, each applies its operation to *(its own value, the opponent's value)*. A `1` beats a `0`, and equal results are a tie. The last bot standing wins.

No build step and no dependencies: plain HTML, CSS and JavaScript ES modules.

## Features

- **Configuration panel**: four bot cards with a name, value, operation, speed slider (1–10) and direction.
- **Name validation**: names must be unique (case-insensitive) and at most 12 characters. Invalid names are highlighted with an error message, and **Battle!** stays disabled until they are fixed.
- **Live placement**: a bot is put on a random free tile as soon as it has a valid name.
- **Game controls**: **Battle!** / **Stop!** toggle (it switches back to **Battle!** when the match ends), **Reset** (new random tiles), **Randomize** (random values, operations, speeds and directions).
- **Arena**: an 8×8 checkerboard drawn on a canvas. Bots bounce off the walls with a small random deflection, freeze briefly on collision, and fade out when they lose. Winners and tied bots carry on at the same speed and direction.
- **Leaderboard**: wins, losses, ties and score (wins − losses) for each bot. Knocked-out bots are struck through and the bot with the most wins gets a 👑.
- **Stalemate detection**: if the bots left can only tie each other (for example, every remaining bot is `1 OR …`), the match ends instead of running forever.
- **Bonus features**:
  - a battle log that shows the formula for each collision (`Ada: 1 OR 0 = 1 · George: NOT 1 = 0`)
  - a game clock
  - 8 starting directions (N, NE, E, SE, S, SW, W, NW)
  - a configurable arena size (4×4 to 12×12)
  - leader highlighting on the leaderboard

## Quick start

ES modules don't load from `file://`, so serve the folder over HTTP with any static server:

```bash
git clone <this-repo-url> boole-bots
cd boole-bots
python -m http.server 8080      # or: npm start  (runs npx http-server on port 8080)
```

Then open <http://localhost:8080>.

The app only uses relative paths, so it also works unchanged from a GitHub Pages sub-folder.

## How to play

1. Name up to four bots. A bot with an empty name sits the match out, and you need at least two bots.
2. Pick each bot's value, operation, speed and direction.
3. Press **Battle!** Press **Stop!** to pause and **Battle!** again to resume.
4. Watch the log to see why each collision was won, lost or tied.

### Collision rules

| Operation | Result for a bot with value `a` hitting a bot with value `b` |
|-----------|---------------------------------------------------------------|
| `AND`     | `a AND b` |
| `OR`      | `a OR b` |
| `XOR`     | `a XOR b` |
| `NOR`     | `NOT (a OR b)` |
| `NOT`     | `NOT b` (unary: it negates the opponent's value) |

Example: **Ada** (`1`, `OR`) meets **George** (`0`, `NOT`).
Ada computes `1 OR 0 = 1` and George computes `NOT 1 = 0`, so Ada wins and George leaves the arena.

Example tie: **Ada** (`1`, `OR`) meets **Grace** (`1`, `AND`). Both compute `1`, so they pass through each other.

## Project structure

```
.
├── index.html          # Page layout and the bot card template
├── styles.css          # Dark theme and responsive grid
├── src/
│   ├── boolean.js      # Truth tables and collision resolution (pure)
│   ├── config.js       # Directions, name validation, random tile placement (pure)
│   ├── engine.js       # Arena simulation: movement, wall bounces, collisions, end of match (pure)
│   ├── leaderboard.js  # Ranking, leader selection, clock formatting (pure)
│   ├── renderer.js     # Canvas drawing of tiles and bots
│   └── main.js         # DOM wiring, controls, log and the animation loop
└── test/               # node:test suites for the pure modules
```

The simulation is DOM-free and works in tile units, so it can be unit tested. `createMatch` takes an injectable random source, which makes the simulation tests deterministic.

## Tests

Requires Node.js 20 or later. There's nothing to install:

```bash
npm test        # runs: node --test
```

The suites cover:

- every truth table
- collision outcomes and ties
- name validation and tile placement
- wall bounces (bots never leave the arena, and a deflected bounce keeps its speed)
- the collision pause, elimination and winner bookkeeping
- stalemate detection
- leaderboard ranking
- a batch of seeded random matches, each of which must end with a single winner or a stalemate

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/3-Advanced/Boole-Bot-Game.md) idea bank.
