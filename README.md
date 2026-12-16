# Random Number Generator

A tiny, no-build web app that draws cryptographically strong random numbers in any range — negatives, decimals and duplicate-free draws included.

## Features

- **Custom range** — set any minimum and maximum; both bounds are inclusive.
- **Negative values** — `-50` to `50` works just like `1` to `100`.
- **Decimal numbers** — choose 0 to 10 decimal places; every value on that grid is equally likely.
- **Batch draws** — generate up to 1000 numbers at once, with lowest / highest / sum / mean shown.
- **No duplicates** — optional draw without replacement (lottery style), efficient even on huge ranges.
- **Strong randomness** — uses the Web Crypto API (`crypto.getRandomValues`), not `Math.random`.
- **Friendly input** — accepts `1.5` or `1,5`, explains exactly what is wrong when a range is invalid.
- **Extras** — copy to clipboard, session history, light/dark theme, keyboard and screen-reader friendly.
- **Zero dependencies, zero build step** — plain HTML, CSS and ES modules.

## Quick start

Requires [Node.js](https://nodejs.org) 20+ (only for the tests and the local server).

```bash
git clone <this-repo-url> random-number-generator
cd random-number-generator
npm start        # serves the folder with `npx serve`
```

Then open the URL printed in the terminal. Any static server works too, for example:

```bash
python -m http.server 8000   # then open http://localhost:8000
```

> ES modules are blocked on `file://` URLs, so open the app through a server rather than double-clicking `index.html`.

The app is fully static and uses only relative paths, so it can be hosted as-is on GitHub Pages, including in a sub-folder.

## Usage

| Goal                  | Minimum | Maximum | Decimal places | Quantity | No duplicates |
| --------------------- | ------- | ------- | -------------- | -------- | ------------- |
| Roll a die            | `1`     | `6`     | `0`            | `1`      | —             |
| Lottery draw (6/49)   | `1`     | `49`    | `0`            | `6`      | ✓             |
| Temperature offset    | `-10`   | `10`    | `1`            | `1`      | —             |
| Probability samples   | `0`     | `1`     | `4`            | `100`    | —             |

Press **Generate** (or Enter in any field). Use **Copy** to put the results on the clipboard as a comma-separated list.

### Using the core module in your own code

`src/rng.js` has no DOM dependency and runs in browsers and Node.js alike:

```js
import { generate, formatNumber } from './src/rng.js';

generate({ min: 1, max: 6 });                                // e.g. [4]
generate({ min: -1, max: 1, decimals: 2, count: 3 });        // e.g. [-0.37, 0.92, 0.05]
generate({ min: 1, max: 49, count: 6, unique: true });       // six distinct numbers

// Inject your own source of floats in [0, 1) for reproducible results:
generate({ min: 1, max: 10 }, () => 0.5);                    // [6]

formatNumber(2.5, 2);                                        // "2.50"
```

Invalid options throw a `TypeError` or `RangeError` with a human-readable message.

## How it works

Every draw happens on an integer grid. The range is multiplied by `10^decimals`, the bounds are rounded *inward* (with a small tolerance so that float noise such as `1.1 × 100 = 110.00000000000001` does not drop a valid bound), an integer is picked uniformly with 53 bits of crypto-grade entropy, and the result is scaled back. Unique draws use a sparse Fisher–Yates shuffle, so picking 500 distinct numbers out of a trillion costs O(500), not O(a trillion).

## Project structure

```
.
├── index.html        # page markup
├── styles.css        # light/dark responsive styling
├── app.js            # DOM wiring: form, result, history, clipboard
├── src/
│   └── rng.js        # core logic: parsing, validation, generation, stats
├── test/
│   └── rng.test.js   # node:test suite for the core logic
├── package.json
└── LICENSE
```

## Tests

```bash
npm test
```

Runs the suite with Node's built-in test runner (`node --test`) — no dependencies to install. It covers input parsing, inclusive bounds, negative and decimal ranges, floating-point edge cases, unique draws and every validation error.

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/1-Beginner/Random-Number-Generator.md) idea bank.
