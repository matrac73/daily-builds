"""Command-line entry point: play in the terminal or launch the Discord bot."""

from __future__ import annotations

import argparse
import os
import random
import sys
from collections.abc import Callable, Iterable
from pathlib import Path

from .card import render_png
from .commands import PREFIX, BattleshipBot
from .render import render_text

TOKEN_VARIABLE = "DISCORD_TOKEN"
QUIT_WORDS = {"quit", "exit"}


def run_repl(
    bot: BattleshipBot,
    lines: Iterable[str],
    write: Callable[[str], None],
    card_path: Path | None = None,
) -> None:
    """Feed ``lines`` to the bot as a single local player and write each answer.

    The ``bb`` prefix is optional here. When ``card_path`` is set, the PNG card
    of the latest board is saved there after every answer that shows a board.
    """
    write("Battleship — type `help` for the rules, `start` to play, `quit` to leave.")
    for line in lines:
        text = line.strip()
        if not text:
            continue
        if text.lower() in QUIT_WORDS:
            break
        reply = bot.handle("local", text) or bot.handle("local", f"{PREFIX} {text}")
        write("")
        write(reply.message.replace("**", ""))  # terminals do not render Markdown bold
        if reply.board is not None:
            write("")
            write(render_text(reply.board, reply.reveal))
            if card_path is not None:
                card_path.write_bytes(render_png(reply.board, reply.reveal))
        write("")


def _stdin_lines() -> Iterable[str]:
    while True:
        try:
            yield input("> ")
        except (EOFError, KeyboardInterrupt):
            return


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="battleship_bot",
        description="Battleship played through chat commands, on Discord or in the terminal.",
    )
    modes = parser.add_subparsers(dest="mode", required=True)

    play = modes.add_parser("play", help="play locally in the terminal")
    play.add_argument("--seed", type=int, help="seed the fleet placement (reproducible games)")
    play.add_argument(
        "--card",
        type=Path,
        metavar="FILE.png",
        help="also save the graphical board card to this file after each move",
    )

    discord = modes.add_parser("discord", help="run the Discord bot")
    discord.add_argument(
        "--text",
        action="store_true",
        help="send the board as a text table instead of an image card",
    )
    return parser


def main(argv: list[str] | None = None) -> None:
    args = _build_parser().parse_args(argv)
    if args.mode == "discord":
        token = os.environ.get(TOKEN_VARIABLE)
        if not token:
            raise SystemExit(f"Set the {TOKEN_VARIABLE} environment variable to your bot token.")
        from .discord_bot import run

        run(token, text_only=args.text)
        return

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    run_repl(BattleshipBot(random.Random(args.seed)), _stdin_lines(), print, args.card)
