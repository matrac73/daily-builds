# Roman ⇄ Decimal Converter

A tiny, dependency-free web app that converts Roman numerals to decimal numbers and back, as you type.

## Features

- **Two-way conversion in one field** — type `MCMXCIV` or `1994`; the direction is detected automatically.
- **Live results** — the conversion updates on every keystroke, and a **Convert** button is there too.
- **Helpful errors** — unknown symbols are named (`"K" is not a Roman numeral symbol`), and non-standard
  spellings get a suggestion (`IIII is not a standard Roman numeral. Did you mean IV (4)?`).
- **Place-value breakdown** — see how a numeral is built: `M 1000 + CM 900 + XC 90 + IV 4`.
- **Shareable links** — `index.html?q=MMXXVI` opens with that conversion already done.
- **Accessible and themeable** — labelled controls, live regions, keyboard friendly, light and dark themes.
- **No build step** — plain HTML, CSS and ES modules; works on any static host (GitHub Pages included).

## Quick start

ES modules need to be served over HTTP (opening `index.html` from disk will not work):

```bash
git clone <repository-url>
cd roman-to-decimal-converter
npm start            # runs `npx serve .`, then open the printed URL
```

Any other static server works too, for example `python -m http.server 8000`.

## Usage

| You type  | You get                                                        |
| --------- | -------------------------------------------------------------- |
| `XIV`     | `14`                                                           |
| `mcmxciv` | `1994` (case does not matter)                                  |
| `2026`    | `MMXXVI`                                                       |
| `IIII`    | Error: not a standard Roman numeral. Did you mean IV (4)?      |
| `XIIZ`    | Error: "Z" is not a Roman numeral symbol.                      |
| `4000`    | Error: standard Roman numerals stop at MMMCMXCIX (3999).       |

The conversion logic is a standalone ES module that you can reuse:

```js
import { convert, decimalToRoman, romanToDecimal } from './src/roman.js';

romanToDecimal('MCMXCIV'); // 1994
decimalToRoman(2026);      // 'MMXXVI'
convert('xiv');            // { direction: 'roman-to-decimal', roman: 'XIV', decimal: 14, parts: [...] }
```

Invalid input throws a `ConversionError` carrying a stable `code` (`empty`, `invalid-symbol`,
`non-standard`, `out-of-range`, `invalid-number`, `mixed`) and a human-readable `message`.

### Validation rules

Only standard Roman numerals from 1 to 3999 are accepted. Instead of a hand-written grammar, the parser
computes the value with the usual add/subtract rule and then checks that converting that value back
gives the exact same numeral. Anything else (`IIII`, `IC`, `VX`…) is rejected with the standard spelling
as a hint.

## Project structure

```
.
├── index.html           # page markup
├── styles.css           # layout, light/dark themes
├── src/
│   ├── roman.js         # pure conversion and validation logic
│   └── app.js           # DOM wiring: live conversion, errors, examples, ?q= links
├── test/
│   └── roman.test.js    # node:test suite for the core logic
├── package.json
└── LICENSE
```

## Tests

The core logic is covered with Node's built-in test runner (Node 18+), no dependencies to install:

```bash
npm test
```

The suite checks known values, a full round trip over every number from 1 to 3999, direction detection
and each error case.

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/1-Beginner/Roman-to-Decimal-Converter.md) idea bank.
