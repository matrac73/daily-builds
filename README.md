# Pearson Regression

Find out whether two sets of numbers are related, right in your browser, with no dependencies and no build step.

## Features

- **Enter pairs by hand**: errors appear next to the field, and Calculate stays disabled until they are fixed.
- **Load a file**: CSV, TSV or plain text, with an optional header row. Unreadable lines are skipped and reported by line number. Loading or clearing can be undone.
- **Get a clear verdict**: the Pearson coefficient, a plain-language interpretation, and the mean and sample standard deviation of each variable.
- **See the relationship**: a scatter plot with hover values and the regression line.
- **Three examples included**: one for each interpretation, using made-up data.
- Works with a keyboard, on small screens, and in light or dark mode.

All statistics are written from scratch in [`src/lib/stats.js`](./src/lib/stats.js).

## Quick start

The app uses ES modules, so it needs to be served over HTTP rather than opened as a file. From the repository root:

```sh
python -m http.server 8000
```

Then open <http://localhost:8000>. Any other static server works too, for example `npx serve`.

## Usage

1. Type an `x` and a `y` value and press **Add** (or Enter). Repeat for at least two pairs.
2. Press **Calculate**.

To load a file instead, use two columns, `x` then `y`:

```csv
Temperature,Car price
-3,24500
1,38900
4,19800
```

Columns can be separated by commas, tabs, semicolons or spaces. Semicolon-separated files may use decimal commas (`1,5;2,25`). The app keeps at most 5,000 pairs.

### Reading the result

| Strength of r (ignoring its sign) | Interpretation |
| --- | --- |
| below 0.3 | No correlation |
| 0.3 up to 0.5 | Neutral |
| 0.5 and above | Some correlation |

The sign of `r` gives the direction. If every value of one variable is the same, `r` is undefined and the app says so. These cut-offs are a rule of thumb, not a significance test, and correlation does not show causation.

### Using the calculations in your own code

```js
import { analyze, interpret } from './src/lib/stats.js';

const { r, line } = analyze([{ x: 1, y: 2 }, { x: 2, y: 3 }, { x: 3, y: 5 }]);
console.log(r.toFixed(3), interpret(r)); // 0.982 Some correlation
console.log(line.slope); // 1.5
```

## Project structure

```text
index.html            Page layout
styles.css            Design tokens and page styles
src/app.js            Application state, connects the components
src/components/       Web Components: form, loader, table, results, plot
src/lib/stats.js      Mean, standard deviation, Pearson r, regression
src/lib/dataset.js    Number validation and file parsing
src/lib/scale.js      Chart axes
src/lib/format.js     Number formatting
src/lib/dom.js        Small DOM and Web Component helpers
samples/              Example data sets
tests/                Unit tests
```

Components receive data through properties and `render()` calls, and report user actions as DOM events. Only `app.js` holds the data.

## Tests

With Node.js 20 or later, and nothing to install:

```sh
node --test
```

The tests cover the statistics (including Anscombe's published data set), parsing, chart scales and formatting.

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/1-Beginner/Pearson-Regression-App.md) idea bank.
