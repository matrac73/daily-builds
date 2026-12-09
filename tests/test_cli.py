import random

import pytest

from battleship_bot.cli import main, run_repl
from battleship_bot.commands import NO_GAME, BattleshipBot


def play(lines, card_path=None):
    output = []
    run_repl(BattleshipBot(random.Random(5)), lines, output.append, card_path)
    return "\n".join(output)


def test_repl_plays_with_or_without_the_prefix():
    transcript = play(["bb start", "shoot 1,1", "bb shoot 1,2"])

    assert "New game" in transcript
    assert "Shots: 2" in transcript
    assert " 1  " in transcript  # the text board is printed


def test_repl_skips_blank_lines_and_stops_on_quit():
    transcript = play(["", "   ", "quit", "start"])
    assert "New game" not in transcript


def test_repl_reports_unknown_commands():
    assert "Unknown command" in play(["fly away"])


def test_repl_without_a_game_explains_how_to_start():
    assert NO_GAME in play(["shoot 1,1"])


def test_repl_saves_the_card_when_asked(tmp_path):
    card = tmp_path / "board.png"
    play(["help"], card)
    assert not card.exists()

    play(["start", "shoot 2,2"], card)
    assert card.read_bytes().startswith(b"\x89PNG")


def test_discord_mode_requires_a_token(monkeypatch):
    monkeypatch.delenv("DISCORD_TOKEN", raising=False)
    with pytest.raises(SystemExit, match="DISCORD_TOKEN"):
        main(["discord"])
