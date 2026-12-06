# CauseEffect

A dependency-free master-detail people directory: click a name in the list (the cause) and the adjacent pane shows that person's details (the effect).

## Features

- **Summary pane** — a vertical list of people with an initials avatar and their city.
- **Detail pane** — full name, address, telephone (as a `tel:` link) and birthday with the current age.
- **Distinct hover and selection effects** — hovering tints and nudges a row; the selected row gets a solid accent fill, bold name and marker bar, which moves when another name is clicked.
- **Deep links** — the selection lives in the URL hash (`index.html#emi-takahashi`), so reload, bookmarks and the back/forward buttons all work.
- **Live filter** — search by name, city or country, case- and accent-insensitive (`benoit` finds *Benoît*).
- **Keyboard friendly** — `↓` from the search box enters the list, `↑` `↓` `Home` `End` move through it, `Enter` selects.
- **Responsive, light and dark** — panes stack on small screens; colours follow the system theme; motion respects `prefers-reduced-motion`.
- **No build step, no dependencies** — native HTML, CSS and ES modules only.

## Quick start

ES modules need to be served over HTTP (opening the file directly via `file://` will not work), so start any static server from the repository root:

```bash
git clone <this-repo-url> cause-effect
cd cause-effect
python -m http.server 8000
```

Then open <http://localhost:8000>. If you prefer Node.js, `npx serve .` works just as well.

## Usage

| Action | Result |
| --- | --- |
| Click a name | The detail pane shows that person and the row is highlighted |
| Click another name | The detail pane refreshes and the highlight moves |
| Type `tokyo` in the filter | Only people matching by name, city or country remain |
| Open `http://localhost:8000/#freya-lindqvist` | The page loads with Freya already selected |
| Press the browser's Back button | The previous selection is restored |

To use your own data, edit the `people` array in [`src/people.js`](./src/people.js):

```js
{
  id: "amelia-hartwell",        // unique, used as the URL hash
  name: "Amelia Hartwell",
  street: "1482 Juniper Ridge Road",
  city: "Boulder",
  state: "Colorado",
  country: "United States",
  telephone: "+1 (303) 555-0142",
  birthday: "1988-03-14",       // ISO 8601
}
```

## Project structure

```
.
├── index.html              # page shell: summary pane + detail pane
├── styles.css              # layout, themes, hover and selection effects
├── src/
│   ├── people.js           # hardcoded (fictional) test data
│   ├── directory.js        # pure logic: search, formatting, keyboard navigation
│   └── app.js              # DOM rendering and event wiring
├── tests/
│   ├── directory.test.js   # unit tests for the pure logic
│   └── people.test.js      # integrity checks on the test data
├── package.json
└── LICENSE
```

All logic that can be wrong in interesting ways (date validation, age calculation, accent-insensitive search, key handling) lives in `src/directory.js`, free of any DOM access, so it runs unchanged in the browser and under Node's test runner.

## Tests

Requires Node.js 20 or later; there is nothing to install.

```bash
npm test
```

or, equivalently, `node --test`.

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/1-Beginner/Cause-Effect-App.md) idea bank.
