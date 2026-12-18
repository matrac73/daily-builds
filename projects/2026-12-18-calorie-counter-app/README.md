# Calorie Counter

Look up the calories in more than 2,000 everyday foods, per portion, straight from the USDA MyPyramid Food Raw Data. It runs entirely in the browser with no build step.

## Features

- **Fast food search** across 2,014 USDA food/portion entries, loaded once from a JSON file at startup.
- **Wildcards**: `*` matches any run of characters and `?` matches exactly one (`*berr` → strawberries, blueberries, cranberry; `c?ke` → cake, coke).
- **Friendly matching**: words match the *start* of food-name words, ignoring case and accents (`eclair` finds "Cream puff or éclair"). Every word you type must match.
- **Ranked results**: names that start with your first word come first, then shorter (more generic) names.
- **Scrollable results panel** showing food, portion size (as `1/2 cup`, not `0.5`) and calories, 25 entries at a time.
- **Match count** next to the results, plus a **Show more** button (down arrow) that loads the next 25.
- **Warnings** when the search box is empty or nothing matches.
- **Clear** button resets the search terms and results.
- **Inverted word index** instead of a linear scan over an array: each search only walks the ~800-word vocabulary.
- Reproducible **data pipeline**: raw USDA CSV → `data/foods.json` with a dependency-free Node script.

## Quick start

You need any static file server, because browsers won't `fetch()` local files opened via `file://`.

```bash
git clone <this-repo-url> calorie-counter
cd calorie-counter
npx serve .                # or: python -m http.server 8080
```

Then open the URL it prints (e.g. <http://localhost:3000>). `npm start` does the same thing on port 8080.

The app works as-is on GitHub Pages, including from a sub-folder, because every path is relative.

## Usage examples

| You type          | You get                                                         |
| ----------------- | --------------------------------------------------------------- |
| `apple pie`       | Apple pie, two crust — 1 piece (1/8 of 9" pie) — 356 kcal, …    |
| `white rice`      | White rice, no fat added / with butter or oil, per portion       |
| `*berr`           | Blueberries, raspberries, strawberries, cranberry sauce, …      |
| `c?ke`            | Pound cake, crab cake, rum & coke, …                             |
| *(nothing)*       | ⚠️ "Please enter a food to search for."                          |
| `zucchini pizza`  | ⚠️ "No foods match …" with a hint                                |

## Data pipeline

The USDA publishes MyPyramid Food Raw Data as an Excel workbook (`Food_Display_Table.xlsx`). Its sheet, saved as CSV, is committed at [`data/Food_Display_Table.csv`](data/Food_Display_Table.csv). To regenerate the JSON the app loads:

```bash
npm run build:data
# or with explicit paths:
node scripts/build-data.mjs data/Food_Display_Table.csv data/foods.json
```

Each row becomes a compact record holding only what the app shows:

```json
{"name":"Ice cream, regular","amount":1,"unit":"cup","calories":267}
```

## Project structure

```
.
├── index.html                  # App shell: search panel and results panel
├── app.js                      # DOM wiring: loads foods.json, renders results
├── styles.css
├── src/
│   ├── csv.js                  # RFC 4180 CSV parser (no dependencies)
│   ├── foods.js                # Row → Food mapping, portion formatting (1/2 cup)
│   └── search.js               # Tokenizer, wildcard matching, inverted index, paging
├── scripts/
│   └── build-data.mjs          # CSV → data/foods.json
├── data/
│   ├── Food_Display_Table.csv  # Raw USDA MyPyramid data
│   └── foods.json              # Generated, loaded by the app
└── test/                       # node:test suites
```

## Tests

The core logic (CSV parsing, row mapping, portion formatting, tokenizing, wildcard search, ranking, paging and the bundled dataset) is covered with Node's built-in test runner. There's nothing to install:

```bash
npm test        # runs: node --test   (Node 20+)
```

## License

[MIT](LICENSE) © 2026 Mathieu Ract. The food data comes from the U.S. Department of Agriculture and is in the public domain.

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/3-Advanced/Calorie-Counter-App.md) idea bank.
