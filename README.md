# Shuffle Deck

A terminal benchmark that races three pseudorandom number generators — Python's built-in, Xorshift and WELL512a — by shuffling a deck of cards thousands of times, then explains who won and why.

## Features

- **Three generators** behind one interface: the platform generator (`random.random`, the Python counterpart of the idea's "JS Random" button), a hand-written **Xorshift32** and a faithful port of **WELL512a.c**.
- **Fair workload**: one round is a full Fisher-Yates shuffle of a 52-card deck (51 draws), timed with the monotonic `perf_counter_ns` clock.
- **Interactive panel** (rich): rounds input, start time / end time / total time of the last test, three algorithm "buttons" and a results table.
- **Input validation**: a warning when the rounds are missing, not an integer, or outside 1 to 10,000.
- **OK / Cancel warning dialog** when you change the rounds before all three tests have been run: OK clears the table, Cancel changes nothing.
- **"Why?" panel**: as soon as two algorithms have run, the fastest and slowest are compared, with the speed-up factor and the reason behind it.
- **Scriptable**: a one-shot `run` command with optional JSON output, and a `deal` command that shows a shuffled deck. `--seed` makes every shuffle reproducible.

## Quick start

Requires Python 3.10+.

```bash
git clone <this-repo> shuffle-deck
cd shuffle-deck
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -e ".[dev]"
python -m shuffledeck
```

## Usage

### Interactive panel

```bash
python -m shuffledeck
```

```text
shuffle> rounds 10000      # set the number of rounds (1 to 10,000)
shuffle> 1                 # run Python Random   (also: py)
shuffle> 2                 # run Xorshift        (also: xor)
shuffle> 3                 # run WELL512a        (also: well)
shuffle> all               # run every test not run yet
shuffle> rounds 500        # asks OK / Cancel if some tests are still missing
shuffle> clear             # empty the results table
shuffle> quit
```

### One-shot benchmark

```bash
python -m shuffledeck run --rounds 10000
```

```text
Results
┌───────────────┬────────┬──────────────┬──────────────┬────────────┬─────────┐
│ Algorithm     │ Rounds │ Time started │ Time ended   │ Total time │ Per sec │
├───────────────┼────────┼──────────────┼──────────────┼────────────┼─────────┤
│ Python Random │ 10,000 │ 10:04:55.205 │ 10:04:55.245 │  40.559 ms │ 246,552 │
│ Xorshift      │ 10,000 │ 10:04:55.255 │ 10:04:55.412 │ 156.261 ms │  63,996 │
│ WELL512a      │ 10,000 │ 10:04:55.412 │ 10:04:55.742 │ 330.545 ms │  30,253 │
└───────────────┴────────┴──────────────┴──────────────┴────────────┴─────────┘
```

Other examples:

```bash
python -m shuffledeck run -r 2000 -a xorshift -a well512a   # pick algorithms
python -m shuffledeck run -r 2000 --json                    # machine-readable
python -m shuffledeck --seed 42 deal -a well512a            # show a shuffled deck
```

Invalid rounds (`run -r 0`, `run -r ten`) print a warning and exit with code 2.

## Why is the fastest algorithm faster?

The ranking is the opposite of what the same experiment gives in C, and that is the interesting part:

| Algorithm | Work per draw | Where it runs |
|---|---|---|
| Python Random | Mersenne Twister, the heaviest algorithm of the three | compiled C, one native call |
| Xorshift | 3 shift/xor steps on a single word | interpreted bytecode |
| WELL512a | 4 list reads, 2 list writes, about 20 bit operations | interpreted bytecode |

In CPython the cost of a draw is dominated by the interpreter, not by the arithmetic: every `<<`, `^` and `&` is a dispatched bytecode working on arbitrary-precision integers that must be masked back to 32 bits. The built-in generator pays that overhead once per draw; the two pure-Python generators pay it for every single operation. Between the two pure-Python generators the classic result holds: Xorshift is roughly twice as fast because it does far less work on far less state, while WELL512a buys better statistical quality and a 2^512 − 1 period.

The lesson generalises: measure in the environment you ship in, because the cheapest algorithm on paper is not always the cheapest at runtime.

## Project structure

```text
shuffledeck/
  rng.py        the three generators and the algorithm registry
  deck.py       52-card deck and Fisher-Yates shuffle
  bench.py      rounds validation, timing, fastest/slowest analysis
  session.py    interactive state and the confirm-before-clearing rule
  cli.py        rich rendering, interactive loop, run and deal commands
tests/          pytest suite (generators, shuffle, benchmark, session, CLI)
```

## Tests

```bash
python -m pytest
```

The suite checks Xorshift32 against known reference values, WELL512a against an independent formulation of the algorithm, shuffle correctness and uniformity, input validation, the OK / Cancel flow and the CLI output.

## License

[MIT](LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/3-Advanced/Shuffle-Deck-App.md) idea bank.
