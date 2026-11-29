# Themewright

Design a browser theme everyone can read — checked against colour-blindness simulations — and export it as an installable Chrome, Edge or Firefox theme, with a night-light extension to match.

## Features

- **Theme editor** — nine colour roles (window frame, toolbar, address bar, new tab page, accent…) with colour pickers, hex fields and six presets.
- **Live preview** — a mock browser window repainted on every change.
- **Colour-blindness simulation** — view the theme as seen with protanopia, deuteranopia, tritanopia or achromatopsia.
- **Contrast report** — WCAG ratio and level (AAA / AA / large text / fail) for every text-on-background pair, under the selected vision type.
- **Fix contrast** — one click adjusts text lightness (hue and saturation are kept) until every pair reaches AA for *all five* vision types.
- **Export for Chrome and Firefox** — generates the right `manifest.json` for each browser and downloads it as a zip, built in the browser by a tiny dependency-free ZIP writer.
- **Night light** — a warm blue-light filter with an Auto / On / Off toggle, a schedule that can cross midnight, and a warmth slider. It runs live on the page, and can be baked into the exported theme colours.
- **Night-light extension** — a companion Manifest V3 extension (`night-light-extension/`) that applies the same filter to every website, automatically at night or on demand from its popup.
- **Share links and autosave** — the theme is encoded in the URL hash for sharing and kept in `localStorage` between visits.

No build step, no dependencies, no tracking: plain HTML, CSS and ES modules.

## Quick start

```bash
git clone <this-repo-url> themewright
cd themewright
npm start            # serves the folder with `npx serve`
```

Then open the URL printed in the terminal. Any static server works just as well, for example:

```bash
python -m http.server 8000   # then open http://localhost:8000
```

(ES modules need `http://`, so opening `index.html` straight from disk will not work.)

## Usage

### Make and install a theme

1. Pick a preset or set each colour yourself, and name the theme.
2. Switch between vision types above the preview. If the report shows a failing pair, press **Fix contrast**.
3. Under **Export and install**, choose your browser and press **Download theme (.zip)**.
4. Install it:
   - **Chrome / Edge / Brave** — unzip, open `chrome://extensions`, enable *Developer mode*, click *Load unpacked* and choose the folder. The theme is applied at once and stays the default until you reset it in *Settings → Appearance*.
   - **Firefox** — open `about:debugging#/runtime/this-firefox`, click *Load Temporary Add-on…* and pick the zip. (Sign the zip on addons.mozilla.org to keep it across restarts.)

The Chrome export looks like this (abridged):

```json
{
  "manifest_version": 3,
  "name": "Midnight Ink",
  "version": "1.0.0",
  "description": "Made with Themewright.",
  "theme": {
    "colors": {
      "frame": [20, 22, 31],
      "toolbar": [35, 39, 56],
      "ntp_link": [122, 162, 247]
    }
  }
}
```

### Night light

- In the app, use **Auto / On / Off**, set the schedule and the warmth. Tick *Bake the night-light warmth into the exported colours* to export a pre-warmed "(Night)" variant of your theme.
- For every website: load the `night-light-extension/` folder with *Load unpacked* (or use **Download night-light extension** in the app to get it as a zip). Click its toolbar icon to toggle it or change the schedule.

### Share a theme

**Copy share link** produces a URL such as `…/index.html#t=14161fa9b1c6…Midnight%20Ink`; opening it loads that theme.

## Project structure

```
index.html                    App shell
styles.css                    App styles
src/
  app.js                      Entry point: registers the components
  store.js                    Observable state, localStorage, share links
  core/                       Pure logic (no DOM) — everything here is unit tested
    color.js                  Hex parsing, luminance, WCAG contrast, HSL
    colorblind.js             Colour-vision-deficiency simulation (Machado et al. 2009)
    theme.js                  Roles, presets, validation, contrast report and repair, encoding
    manifest.js               Chrome (MV3) and Firefox theme manifests
    zip.js                    Store-only ZIP writer with CRC-32
  components/                 Web Components
    store-element.js          Base class: build once, patch on state change
    preset-gallery.js         <preset-gallery>
    theme-editor.js           <theme-editor>
    vision-switch.js          <vision-switch>
    browser-preview.js        <browser-preview> (shadow DOM)
    contrast-report.js        <contrast-report>
    night-overlay.js          <night-overlay>
    export-panel.js           <export-panel>
night-light-extension/        Standalone MV3 extension, loadable as-is
  manifest.json
  background.js               Service worker: evaluates the schedule every minute
  content.js                  Paints the multiply-blended overlay on each page
  popup.html / popup.js       Toolbar popup
  night-light-controls.js     <night-light-controls>, shared with the web app
  nightlight.js               Schedule and warmth logic, shared with the web app
tests/                        node:test suites
```

The night-light logic and its controls live inside the extension folder so that the folder is self-contained; the web app imports them from there rather than duplicating them.

## Tests

```bash
npm test
```

Runs 44 tests with Node's built-in runner (Node 20+, no install needed). They cover colour maths, the vision simulation, theme validation, contrast repair, share-link encoding, both manifest formats, the night-light schedule, and the ZIP writer (read back by an independent parser).

## Browser support notes

- The app needs a current Chromium, Firefox or Safari.
- Theme export: Chromium-based browsers and Firefox.
- Night-light extension: Chromium-based browsers (it uses an MV3 module service worker).

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/2-Intermediate/Chrome-Theme-Extension.md) idea bank.
