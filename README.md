# Lorem Ipsum Generator

Seedable lorem ipsum placeholder text, as a zero-dependency Python CLI/library **and** a static web page that produce exactly the same output.

## Features

- **Type a number, get paragraphs** — in the browser or in the terminal.
- **One-click copy** in the web UI (plain text or HTML `<p>` tags); `--copy` on the command line.
- **Paragraphs, sentences or words** — pick the unit you need (1 to 1000).
- **Reproducible** — every result has a seed; the same seed gives the same text, in Python *and* in JavaScript. The web page even shows the equivalent CLI command.
- **Classic opening** — starts with "Lorem ipsum dolor sit amet…" unless you opt out.
- **No dependencies, no build step** — Python standard library only; the web app is plain HTML/CSS/ES modules.

## Quick start

### Web app

The page is fully static. Open it through any static file server (ES modules do not load from `file://`):

```bash
python -m http.server 8000
```

Then browse to <http://localhost:8000/>. It also works as-is on GitHub Pages, including from a sub-folder.

### Command line

Requires Python 3.9+. Nothing to install:

```bash
python -m lorem_ipsum 3
```

Or install it to get the `lorem-ipsum` command:

```bash
pip install .
lorem-ipsum 3
```

## Usage

```text
lorem-ipsum [count] [-u {paragraphs,sentences,words}] [-f {text,html}] [-s SEED] [--no-classic] [-c]
```

| Option | Description |
| --- | --- |
| `count` | How many units to generate, 1–1000 (default: 5) |
| `-u`, `--unit` | `paragraphs` (default), `sentences` or `words` |
| `-f`, `--format` | `text` (default) or `html` (`<p>` tags) |
| `-s`, `--seed` | Integer seed for reproducible output (default: random) |
| `--no-classic` | Do not start with "Lorem ipsum dolor sit amet…" |
| `-c`, `--copy` | Also copy the result to the clipboard |

Examples:

```bash
python -m lorem_ipsum 3                      # three paragraphs
python -m lorem_ipsum 2 --format html        # two <p>…</p> paragraphs
python -m lorem_ipsum 50 --unit words        # exactly fifty words
python -m lorem_ipsum 4 --unit sentences --seed 42 --no-classic
python -m lorem_ipsum 5 --copy               # print and copy to the clipboard
```

`--copy` uses the platform's native tool: `clip` on Windows, `pbcopy` on macOS, and `wl-copy`, `xclip` or `xsel` on Linux.

### As a library

```python
from lorem_ipsum import generate, render

blocks = generate(3, seed=42)             # list of 3 paragraphs
print(render(blocks, "html"))             # <p>…</p> per paragraph
print(generate(12, "words", classic=False)[0])
```

## How it works

Text is assembled from a pool of classic pseudo-Latin words: sentences of 6–16 words with occasional commas, paragraphs of 4–8 sentences, and no word repeated twice in a row.

Randomness comes from [mulberry32](https://gist.github.com/tommyettinger/46a874533244883189143505d203312c), a tiny 32-bit PRNG, driven only through integer operations. That makes the algorithm portable bit-for-bit between Python (`lorem_ipsum/generator.py`) and JavaScript (`lorem.js`), so a seed shown in the browser reproduces the same text in the terminal.

## Project structure

```text
.
├── index.html            # web UI (static, served from the repo root)
├── app.js                # DOM wiring: form, validation, copy button
├── lorem.js              # generator, JavaScript port
├── style.css
├── lorem_ipsum/
│   ├── generator.py      # generator, reference implementation
│   ├── cli.py            # argparse command-line interface
│   ├── clipboard.py      # cross-platform clipboard copy
│   └── __main__.py       # python -m lorem_ipsum
├── tests/
│   ├── test_generator.py # counts, structure, determinism, validation
│   ├── test_cli.py       # CLI options, errors, clipboard
│   └── test_parity.py    # Python vs JavaScript output equality
└── pyproject.toml
```

## Tests

```bash
pip install pytest
python -m pytest
```

The parity test runs `lorem.js` with Node.js and compares its output to Python's for a range of seeds; it is skipped automatically when `node` is not installed.

## License

[MIT](LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/1-Beginner/Lorem-Ipsum-Generator.md) idea bank.
