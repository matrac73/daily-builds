# Sports Bracket Generator

Draw, fill in and print single-elimination tournament brackets in your browser. No account, no build step, no dependencies.

## Features

- **Tournament settings**: name, start and end dates, and 2 to 64 teams.
- **Clear warnings** for invalid or reversed dates and for odd team counts, with the nearest valid counts suggested.
- **Any even number of teams**, not just powers of two. Top seeds get byes, and seeds 1 and 2 can only meet in the final.
- **Editable bracket**: type team names, match dates and scores straight into it. Winners advance on their own, and their path is highlighted.
- **Safe corrections**: if a corrected score changes who advances, later scores that no longer apply are cleared. Other results stay.
- **Match checks**: ties and dates outside the tournament are flagged on the match itself.
- **Saved automatically** in your browser's `localStorage`. Nothing leaves your machine.
- **Printable** in landscape, with light and dark themes on screen.

## Quick start

The app uses ES modules, so it needs to be served over HTTP rather than opened as a file. From the project folder, with [Node.js](https://nodejs.org) 20 or later:

```sh
npx serve .
```

Then open the address it prints (usually <http://localhost:3000>). Any other static server works too, including GitHub Pages.

## Usage

1. Enter a name, both dates and the number of teams, then choose **Create bracket**. To look around first, choose **Open an example**.
2. Type team names into the first round. The number beside each team is its seed, so put your strongest team at 1.
3. Enter both scores of a match to send the winner through. A tie has no winner, so include extra time or penalties in the score.
4. Change the name or dates at any time with **Update bracket**. Changing the number of teams keeps the names that fit but erases match scores and dates, after asking you.
5. Choose **Print** for a paper copy or a PDF. Larger brackets span several pages.

The logic can also be used without the page:

```js
import { buildRounds, createTournament, getChampion, setScore } from './src/bracket.js';

let cup = createTournament({
  name: 'Office Cup',
  startDate: '2027-03-01',
  endDate: '2027-03-05',
  teamCount: 2,
});

const final = () => buildRounds(cup)[0].matches[0];
cup = setScore(cup, final(), 0, 3);
cup = setScore(cup, final(), 1, 1);

getChampion(buildRounds(cup)); // 0, the index of the first team
```

## Project structure

```
index.html             Page markup
styles.css             Layout, bracket connectors, themes, print styles
src/
  app.js               Entry point: holds the state and wires everything together
  bracket.js           Seeding, byes, advancement and score rules (pure functions)
  validation.js        Settings, score and match checks (pure functions)
  storage.js           Saving, and validated loading
  settings-form.js     Settings form and its warnings
  bracket-view.js      Bracket DOM, built once and then updated in place
  example.js           Example tournament
test/                  Unit tests
```

Only what the user typed is stored. Pairings and winners are recomputed from it on every change, so the bracket can't contradict its own scores.

## Tests

```sh
npm test
```

The tests use Node's built-in runner, so there is nothing to install.

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/2-Intermediate/Sports-Bracket-Generator.md) idea bank.
