# TZ · Timezone Slackbot

A Slack-style `/tz` command that charts where — and when — your teammates are, built with dependency-free vanilla Web Components.

Type `/tz @fred @nisha @ming` in the chat box and the TZ bot answers with a stacked chart: one row per person, one column per UTC offset from −12 to +14, and a pill showing each person's current local time at their exact offset.

```
            -12 … -7  -6  -5 …  0  +1 … +5  +6  +7  +8 … +14
@fred  CST          [03:07]
@nisha IST                                [14:37]
@ming  CST                                         [17:07]
```

## Features

- **`/tz <user-name> <user-name>…`** — tabular chart of each user's time zone; names may be written `fred`, `@fred`, separated by spaces or commas, in any case.
- **Alternating row colours**, a sticky name column and a highlighted column for *your own* offset keep the chart readable.
- **Time zone abbreviations** next to each name (`IST`, `CEST`, `AEDT`…), DST-aware in both hemispheres, plus the exact offset (`UTC+5:30`) and current local time.
- **Fractional offsets** are placed precisely: India (`+5:30`) sits halfway between `+5` and `+6`, Nepal (`+5:45`) three quarters of the way.
- **`@channel` / `@here` / `@everyone`** chart the whole team; **raw IANA zones** work too (`/tz @sofia Asia/Tokyo`).
- **Editable team directory** in the sidebar (add / remove teammates, any IANA zone with autocomplete), saved in `localStorage`. Click a teammate to mention them.
- Unknown names are reported without hiding the people who were found; command history with <kbd>↑</kbd>/<kbd>↓</kbd>.
- Light and dark themes (follows the system), responsive layout, keyboard and screen-reader friendly table markup.
- No build step, no dependencies, no network calls: time zone data comes from the browser's own `Intl` API.

## Quick start

The app is plain HTML/CSS/ES modules. ES modules need HTTP, so serve the folder with any static server:

```bash
git clone <this-repo-url> timezone-slackbot
cd timezone-slackbot
npx serve .            # or: python -m http.server 8000
```

Then open the URL printed by the server (e.g. <http://localhost:3000>). It also works as-is on GitHub Pages, including from a sub-folder (all paths are relative).

## Usage examples

| Command | Result |
| --- | --- |
| `/tz fred nisha ming` | Chart for three teammates |
| `/tz @fred, @nisha` | Same thing with mentions and commas |
| `/tz @channel` | Everyone in the team directory |
| `/tz @sofia Europe/Paris Asia/Tokyo` | A teammate next to two raw IANA zones |
| `/tz ghost fred` | Charts `@fred` and tells you `@ghost` is unknown |

To add someone, fill in *Add a teammate* in the sidebar with a user name and an IANA zone such as `America/Toronto`.

## Project structure

```
index.html                 Entry point (loads <tz-app>)
styles.css                 Design tokens (light/dark) and page reset
src/
  core/                    Pure logic — no DOM, fully unit-tested
    command.js             Parses the /tz command
    timezone.js            Offsets, abbreviations, local time (Intl)
    directory.js           Team directory: find / add / remove / sanitize
    chart.js               Chart model: columns, rows, fractional placement
    bot.js                 Glue: message text → reply (chart, summary, missing)
  components/              Web Components (shadow DOM, constructable stylesheets)
    tz-app.js              Shell: sidebar + message feed + composer, owns state
    tz-directory.js        Team sidebar
    tz-composer.js         Message box with history and examples
    tz-chart.js            The stacked time zone table
    dom.js                 Tiny element / stylesheet helpers
  storage.js               localStorage persistence
tests/                     node:test suites for src/core
```

## Tests

The core logic is covered by 38 tests using Node's built-in runner (Node 20+, no install needed):

```bash
npm test        # or: node --test
```

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/2-Intermediate/Timezone-Slackbot.md) idea bank.
