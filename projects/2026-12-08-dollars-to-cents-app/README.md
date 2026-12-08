# Dollars to Cents

Type a dollar amount, get the total in cents and the fewest quarters, dimes, nickels and pennies that add up to it — in plain HTML, CSS and JavaScript.

## Features

- **Live conversion** — the total in cents updates as you type.
- **Fewest-coin breakdown** — quarters, dimes, nickels and pennies, with a small coin pile drawn for each.
- **Exact math** — amounts are parsed digit by digit into integer cents, so `0.29`, `1.15` or `19.99` never lose a cent to floating-point rounding.
- **Forgiving input** — accepts `2.75`, `$2.75`, `.5`, `2.` and `1,234.56`.
- **Clear errors** — negative amounts, more than two decimals, malformed numbers and amounts over $1,000,000,000 each get their own message.
- **Accessible and responsive** — labelled input, live-region results, keyboard-friendly, light and dark themes, reduced-motion support.
- **No frameworks, no build step, no dependencies.**

## Quick start

The app uses ES modules, so it has to be served over HTTP (opening `index.html` from disk will not load the scripts).

```bash
git clone <this-repo-url> dollars-to-cents
cd dollars-to-cents
npx serve .
```

Then open the URL printed in the terminal (usually <http://localhost:3000>). Any static server works just as well, for example `python -m http.server 8000`.

## Usage

Type an amount in the field, or click one of the example chips.

| Input      | Total cents | Quarters | Dimes | Nickels | Pennies | Coins |
| ---------- | ----------- | -------- | ----- | ------- | ------- | ----- |
| `0.58`     | 58          | 2        | 0     | 1       | 3       | 6     |
| `$2.75`    | 275         | 11       | 0     | 0       | 0       | 11    |
| `.99`      | 99          | 3        | 2     | 0       | 4       | 9     |
| `1,234.56` | 123,456     | 4,938    | 0     | 1       | 1       | 4,940 |

The logic is also usable on its own from any ES module:

```js
import { parseDollars, makeChange, formatDollars } from './src/money.js';

parseDollars('$2.75');   // { ok: true, cents: 275 }
parseDollars('2.755');   // { ok: false, reason: 'precision', message: '…' }
makeChange(58).coins;    // quarter ×2, dime ×0, nickel ×1, penny ×3
makeChange(58).totalCoins; // 6
formatDollars(123456);   // '$1,234.56'
```

## How it works

1. **Parsing** — a regular expression splits the input into whole dollars and a fractional part. Cents are computed as `whole × 100 + fraction` on integers; the value is never multiplied as a float.
2. **Change-making** — a greedy pass takes as many of the largest coin as fit, then moves to the next one. For US denominations (25, 10, 5, 1) greedy is always optimal; the test suite confirms it against a dynamic-programming reference for every amount up to $5.00.

## Project structure

```
.
├── index.html           # Page markup
├── styles.css           # Styles, light/dark themes
├── src/
│   ├── money.js         # Pure logic: parseDollars, makeChange, formatDollars
│   └── app.js           # DOM wiring and rendering
├── tests/
│   └── money.test.js    # Unit tests for the pure logic
├── package.json
└── LICENSE
```

## Tests

Requires Node.js 20 or later; there is nothing to install.

```bash
npm test
```

This runs the built-in Node test runner (`node --test`) over `tests/`.

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/1-Beginner/Dollars-To-Cents-App.md) idea bank.
