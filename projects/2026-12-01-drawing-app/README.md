# Sketchpad

A tiny, dependency-free drawing app for the browser: sketch with the mouse, a pen or a finger, then save or share the result.

## Features

- **Freehand brush** with smoothed strokes, plus an **eraser**
- **Shapes**: line, rectangle, ellipse and five-point star, outlined or filled, with a live preview while dragging
- **Colors**: seven quick swatches and a full custom color picker
- **Tool size** from 1 to 80 px
- **Undo / redo** for everything, including **Clear** (so clearing never needs a confirmation)
- **Export** as PNG or JPG at a fixed 1600 × 1000 resolution, whatever the window size
- **Share** through the native share sheet where the browser supports it, falling back to copying the image to the clipboard, then to a download
- Works with mouse, touch and stylus (Pointer Events), and scales to fit any window
- No build step, no dependencies: plain HTML, CSS and ES modules

## Quick start

ES modules do not load from `file://`, so serve the folder with any static server:

```bash
git clone <this-repo-url> sketchpad
cd sketchpad
npx serve .
```

Then open the URL printed in the terminal (usually <http://localhost:3000>). `python -m http.server` works just as well. The app is also ready for GitHub Pages as-is: `index.html` sits at the repository root and every path is relative.

## Usage

| Action | How |
| --- | --- |
| Draw | Pick a tool, then drag on the canvas |
| Draw a dot | Click once with the brush |
| Draw a shape | Pick line / rectangle / ellipse / star and drag from corner to corner |
| Fill shapes | Tick **Fill shapes** before drawing |
| Change color | Click a swatch or the custom color picker |
| Change size | Move the **Size** slider |
| Undo / redo | **Undo** / **Redo** buttons, or `Ctrl+Z` / `Ctrl+Y` (`Ctrl+Shift+Z`) |
| Clear | **Clear** button (undoable) |
| Save | **Save PNG** or **Save JPG** |
| Share | **Share** |

Keyboard shortcuts for tools: `B` brush, `E` eraser, `L` line, `R` rectangle, `O` ellipse, `S` star.

## How it works

A drawing is not stored as pixels but as an ordered list of operations (strokes, shapes, clears). Committed operations are painted on one canvas, while the gesture in progress is previewed on a transparent overlay canvas stacked on top, so a shape can be dragged around without repainting the whole picture. Undo and redo simply move operations between two stacks and replay what is left after the most recent clear.

## Project structure

```
index.html         Markup: toolbar and the two stacked canvases
styles.css         Layout and theme
src/
  app.js           DOM wiring: pointer gestures, toolbar, keyboard, export, share
  ops.js           Drawing operations: creating and extending strokes and shapes
  history.js       Undo/redo stack
  render.js        Paints operations onto a 2D canvas context
  geometry.js      Coordinate mapping, bounding boxes, star vertices
  export.js        Image formats, filenames, canvas-to-blob encoding
tests/             Unit tests for every module except the DOM wiring
```

## Tests

The core logic is pure and tested with Node's built-in test runner (Node 20+, no install needed):

```bash
npm test
```

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/2-Intermediate/Drawing-App.md) idea bank.
