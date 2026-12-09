# Battleship Bot

A Discord bot (and terminal game) that lets you hunt a hidden fleet with `bb` chat commands, answering every shot with a graphical board card.

## Features

- **Chat commands** — `bb help`, `bb start`, `bb shoot r,c`, `bb board`, `bb surrender`.
- **Graphical board card** — after each shot the bot posts an embed with a PNG of the grid: misses, hits, sunk ships, and the full fleet once you surrender. The PNG is drawn and encoded with the Python standard library only (`zlib` + `struct`), no imaging dependency.
- **Text fallback** — `--text` sends the board as a monospace table instead of an image.
- **One game per player, per channel** — several people can play side by side in the same channel without stepping on each other.
- **Play without Discord** — the same commands run in a local terminal REPL, handy for trying the game or hacking on it.
- **Standard library first** — the engine, command router and renderers have zero dependencies. Only the Discord adapter needs `discord.py`.

## Quick start

Requires Python 3.10+.

### Play in the terminal (no install, no account)

```bash
git clone <this-repo> battleship-bot
cd battleship-bot
python -m battleship_bot play
```

Options: `--seed 42` for a reproducible fleet, `--card board.png` to also save the graphical card after each move.

### Run the Discord bot

1. Create an application and a bot in the [Discord Developer Portal](https://discord.com/developers/applications), enable the **Message Content Intent** on the *Bot* page, and copy the bot token.
2. Invite the bot to your server with the `bot` scope and the *Send Messages*, *Embed Links* and *Attach Files* permissions.
3. Install the Discord dependency and start the bot:

```bash
pip install "discord.py>=2.3"
export DISCORD_TOKEN="your-bot-token"      # PowerShell: $env:DISCORD_TOKEN = "your-bot-token"
python -m battleship_bot discord           # add --text for text boards instead of image cards
```

The token is only ever read from the `DISCORD_TOKEN` environment variable; never commit it.

## Usage

| Command | Effect |
| --- | --- |
| `bb help` | Show the rules and the command list |
| `bb start` | Start a new game: 5 ships hidden on a 10x10 grid |
| `bb shoot r,c` | Fire at row `r`, column `c` (1 to 10) — `bb shoot 3 7` works too |
| `bb board` | Show the board and your stats again |
| `bb surrender` | Give up and reveal where the fleet was |

The fleet is the classic one — Carrier (5), Battleship (4), Cruiser (3), Submarine (3), Destroyer (2) — placed at random, horizontally or vertically, never overlapping. Sink all five to win.

A terminal session looks like this (in the terminal the `bb` prefix is optional):

```text
> start

⚓ New game! 5 ships are hidden on a 10x10 grid. Fire with `bb shoot r,c`.

> shoot 4,5

💥 Hit at 4,5!
Shots: 1 · Hits: 1 · 5 ships left

    1  2  3  4  5  6  7  8  9 10
 1  .  .  .  .  .  .  .  .  .  .
 2  .  .  .  .  .  .  .  .  .  .
 3  .  .  .  .  .  .  .  .  .  .
 4  .  .  .  .  X  .  .  .  .  .
 5  .  .  .  .  .  .  .  .  .  .
 ...

. unknown   o miss   X hit   # sunk
```

On Discord the same reply arrives as an embed whose image is the board card: dark blue tiles for unknown water, a pale dot for a miss, an orange tile for a hit, a dark red crossed tile for a sunk ship, and grey tiles for the ships you never found once you surrender. The shot that sinks the last ship earns a congratulations message with your shot count and accuracy.

### Using the pieces as a library

The command router is platform-agnostic, so wiring it to another chat system takes a few lines:

```python
from battleship_bot.commands import BattleshipBot
from battleship_bot.card import render_png
from battleship_bot.render import render_text

bot = BattleshipBot()
reply = bot.handle("player-1", "bb start")   # None if the text is not a bb command
print(reply.message)
print(render_text(reply.board, reply.reveal))                        # text table
open("board.png", "wb").write(render_png(reply.board, reply.reveal)) # image card
```

## Project structure

```text
battleship_bot/
  engine.py       Game rules: fleet placement, shots, win / surrender (no I/O)
  commands.py     `bb` command parsing and per-player game sessions
  render.py       Monospace text board
  card.py         PNG board card, pure standard library
  discord_bot.py  Discord adapter (the only module that needs discord.py)
  cli.py          `play` and `discord` entry points
tests/            pytest suite for the engine, commands, renderers and CLI
```

## Tests

```bash
pip install pytest
python -m pytest
```

The suite covers the engine rules, every chat command, both renderers (the PNG is decoded and its pixels checked) and the terminal REPL. The Discord adapter itself is a thin layer over those pieces and is not exercised against the live Discord API.

## License

[MIT](LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/3-Advanced/Battleship-Bot.md) idea bank.
