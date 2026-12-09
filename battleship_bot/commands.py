"""The ``bb`` chat commands, independent of any chat platform.

``BattleshipBot.handle`` turns one line of chat into a ``Reply``. Adapters
(Discord, the terminal) only have to deliver that reply and pick a renderer
for the board that comes with it.
"""

from __future__ import annotations

import random
import re
from collections.abc import Hashable
from dataclasses import dataclass

from .engine import (
    DEFAULT_FLEET,
    DEFAULT_SIZE,
    AlreadyShotError,
    Board,
    Game,
    Outcome,
    OutOfBoundsError,
)

PREFIX = "bb"

_COORDS = re.compile(r"\s*([0-9]{1,4})\s*[,\s]\s*([0-9]{1,4})\s*")

_FLEET_LINES = "\n".join(f"- {name} ({length} cells)" for name, length in DEFAULT_FLEET)

HELP_TEXT = f"""**Battleship** — sink the hidden fleet in as few shots as you can.

**Rules**
A fleet of {len(DEFAULT_FLEET)} ships is hidden on a {DEFAULT_SIZE}x{DEFAULT_SIZE} grid. \
Ships lie horizontally or vertically and never overlap:
{_FLEET_LINES}
Each shot targets one cell and is reported as a miss, a hit, or a sunk ship. \
You win when every ship is sunk.

**Commands**
`{PREFIX} help` — show these rules
`{PREFIX} start` — start a new game
`{PREFIX} shoot r,c` — fire at row `r`, column `c` (both from 1 to {DEFAULT_SIZE})
`{PREFIX} board` — show the board again
`{PREFIX} surrender` — give up and reveal the fleet"""

NO_GAME = f"No game in progress. Type `{PREFIX} start` to begin."
SHOOT_USAGE = f"Usage: `{PREFIX} shoot r,c` — for example `{PREFIX} shoot 3,7`."


@dataclass(frozen=True)
class Reply:
    """What the bot answers: a message, and optionally a board to display."""

    message: str
    board: Board | None = None
    reveal: bool = False
    """Show the ships the player never found (after a surrender)."""


class BattleshipBot:
    """Routes chat lines to games, keeping one game per player key."""

    def __init__(self, rng: random.Random | None = None) -> None:
        self._rng = rng or random.Random()
        self._games: dict[Hashable, Game] = {}
        self._handlers = {
            "help": self._help,
            "start": self._start,
            "shoot": self._shoot,
            "board": self._board,
            "surrender": self._surrender,
        }

    def handle(self, player: Hashable, text: str) -> Reply | None:
        """Answer one chat line, or return ``None`` if it is not a ``bb`` command.

        ``player`` identifies whose game the line belongs to; any hashable
        works (a Discord adapter typically passes ``(channel_id, user_id)``).
        """
        words = text.split(maxsplit=2)
        if not words or words[0].lower() != PREFIX:
            return None
        command = words[1].lower() if len(words) > 1 else "help"
        argument = words[2] if len(words) > 2 else ""
        handler = self._handlers.get(command)
        if handler is None:
            return Reply(f"Unknown command. Type `{PREFIX} help` for the list.")
        return handler(player, argument)

    def _help(self, player: Hashable, argument: str) -> Reply:
        return Reply(HELP_TEXT)

    def _start(self, player: Hashable, argument: str) -> Reply:
        if player in self._games:
            return Reply(
                f"You already have a game in progress. Keep firing with "
                f"`{PREFIX} shoot r,c`, or `{PREFIX} surrender` to give up.",
                self._games[player].board,
            )
        game = Game.new(self._rng)
        self._games[player] = game
        return Reply(
            f"⚓ New game! {len(game.board.ships)} ships are hidden on a "
            f"{game.board.size}x{game.board.size} grid. "
            f"Fire with `{PREFIX} shoot r,c`.",
            game.board,
        )

    def _shoot(self, player: Hashable, argument: str) -> Reply:
        game = self._games.get(player)
        if game is None:
            return Reply(NO_GAME)
        match = _COORDS.fullmatch(argument)
        if match is None:
            return Reply(SHOOT_USAGE)
        row, col = int(match[1]), int(match[2])
        try:
            result = game.shoot(row - 1, col - 1)
        except OutOfBoundsError:
            return Reply(f"Out of range: rows and columns go from 1 to {game.board.size}.")
        except AlreadyShotError:
            return Reply(f"You already fired at {row},{col}. Pick another cell.", game.board)

        if result.won:
            del self._games[player]
            return Reply(
                f"🎉 Congratulations! The {result.ship} went down at {row},{col} and "
                f"the whole fleet is sunk — {game.shots_fired} shots, "
                f"{game.accuracy:.0%} accuracy. Type `{PREFIX} start` to play again.",
                game.board,
            )
        if result.outcome is Outcome.SUNK:
            headline = f"🔥 Hit at {row},{col} — you sank the {result.ship}!"
        elif result.outcome is Outcome.HIT:
            headline = f"💥 Hit at {row},{col}!"
        else:
            headline = f"🌊 Miss at {row},{col}."
        return Reply(f"{headline}\n{_stats(game)}", game.board)

    def _board(self, player: Hashable, argument: str) -> Reply:
        game = self._games.get(player)
        if game is None:
            return Reply(NO_GAME)
        return Reply(_stats(game), game.board)

    def _surrender(self, player: Hashable, argument: str) -> Reply:
        game = self._games.pop(player, None)
        if game is None:
            return Reply(NO_GAME)
        game.surrender()
        return Reply(
            f"🏳️ You surrendered after {game.shots_fired} shots with "
            f"{_plural(game.board.ships_remaining, 'ship')} still afloat. "
            f"Here is where the fleet was hiding. Type `{PREFIX} start` for a rematch.",
            game.board,
            reveal=True,
        )


def _stats(game: Game) -> str:
    return (
        f"Shots: {game.shots_fired} · Hits: {game.board.hits} · "
        f"{_plural(game.board.ships_remaining, 'ship')} left"
    )


def _plural(count: int, noun: str) -> str:
    return f"{count} {noun}" if count == 1 else f"{count} {noun}s"
