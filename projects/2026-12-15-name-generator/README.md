# GRU Name Generator

Invent new names letter by letter with a character-level GRU recurrent neural network written from scratch in pure Python — no NumPy, no ML framework — plus a static web page that runs the trained model in your browser.

## Features

- **Prefix-driven generation**: give the first 2–3 letters (or none) and the network completes the name.
- **A real RNN, fully readable**: a GRU with hand-written backpropagation through time and an Adam optimizer, using only the Python standard library. The gradients are verified against finite differences in the tests.
- **Two bundled models**: first names and dinosaurs, each trained on the lists in `data/`.
- **Creativity control**: a sampling temperature from safe and typical to wild.
- **New names only**: results that already exist in the training data are filtered out by default.
- **Command line and browser**: a `python -m namegen` CLI, and a no-build web UI (`index.html`) that loads the same weights and samples in JavaScript. Click a name to copy it.
- **Train your own**: point the trainer at any text file with one name per line; early stopping on a held-out split keeps the best epoch.

## Quick start

Requires Python 3.9+. Generating and training need no dependencies.

```bash
git clone <this-repo-url> name-generator
cd name-generator
python -m namegen generate ma
```

To use the web UI, serve the folder with any static server and open the page:

```bash
python -m http.server 8000
# then open http://localhost:8000/
```

## Usage

Generate ten first names starting with "ma":

```bash
python -m namegen generate ma
```

Generate five dinosaur names starting with "tri", reproducibly:

```bash
python -m namegen generate tri --dataset dinosaurs --count 5 --seed 42
```

Turn the creativity up or down, or allow names that exist in the training data:

```bash
python -m namegen generate el --temperature 1.2
python -m namegen generate jo --temperature 0.5 --allow-known
```

Train a model on your own list and generate from it:

```bash
python -m namegen train data/people.txt -o my-model.json --hidden 48 --epochs 30
python -m namegen generate an --model my-model.json
```

Training prints the training and held-out validation loss after every epoch. It stops early once the validation loss has not improved for `--patience` epochs (default 3) and saves the weights of the best epoch, so the model does not simply memorise its list. The bundled models were trained with `--hidden 48 --epochs 40 --learning-rate 0.004 --patience 4` and take a few minutes each on a laptop.

| `generate` option | Default | Meaning |
| --- | --- | --- |
| `prefix` | *(empty)* | First letters of the name |
| `-d, --dataset` | `people` | Bundled model: `people` or `dinosaurs` |
| `-m, --model` | | Path to a model file (overrides `--dataset`) |
| `-n, --count` | `10` | Number of names |
| `-t, --temperature` | `0.8` | Creativity: lower is safer, higher is wilder |
| `--max-length` | `20` | Longest name allowed |
| `--allow-known` | off | Keep names found in the training data |
| `--seed` | | Random seed for reproducible output |

Use it as a library:

```python
import random
from namegen import generate_names
from namegen.gru import load_model

model, vocab, _ = load_model("models/people.json")
print(generate_names(model, vocab, random.Random(1), count=5, prefix="so"))
```

## How it works

Each name becomes a sequence of character ids wrapped in a boundary token. At every step the GRU reads one character, updates its hidden state, and predicts a probability for each possible next character:

```
z  = sigmoid(Wz[x] + Uz·h + bz)        update gate
r  = sigmoid(Wr[x] + Ur·h + br)        reset gate
n  = tanh(Wn[x] + r * (Un·h) + bn)     candidate state
h' = (1 - z) * n + z * h
p  = softmax(V·h' + c)
```

Training minimises the cross-entropy of the true next character with backpropagation through time and Adam. To generate, the prefix is fed through the network, then letters are sampled from `p` (sharpened or flattened by the temperature) until the model emits the boundary token.

## Project structure

```
namegen/
  data.py        name loading and character vocabulary
  gru.py         GRU forward pass, backpropagation, model save/load
  training.py    Adam optimizer and the training loop with early stopping
  sampling.py    prefix-conditioned name sampling
  cli.py         `python -m namegen` commands
data/            training lists (one name per line)
models/          trained weights as JSON
index.html       web UI (with style.css, app.js)
gru.js           GRU inference in JavaScript, mirroring the Python code
tests/           pytest suite
```

## Tests

```bash
python -m pip install pytest
python -m pytest
```

## License

[MIT](LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/2-Intermediate/Name-Generator.md) idea bank.
