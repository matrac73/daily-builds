import io
import json

import pytest
from rich.console import Console

from shuffledeck.cli import InteractiveApp, main
from shuffledeck.session import Session


def make_console() -> Console:
    return Console(file=io.StringIO(), width=120, force_terminal=False, color_system=None)


def output(console: Console) -> str:
    return console.file.getvalue()


class Dialog:
    """Stand-in for the OK / Cancel warning dialog."""

    def __init__(self, answer: bool) -> None:
        self.answer = answer
        self.questions: list[str] = []

    def __call__(self, question: str) -> bool:
        self.questions.append(question)
        return self.answer


def make_app(answer: bool = True):
    console, dialog = make_console(), Dialog(answer)
    return InteractiveApp(console, Session(seed=1), dialog), console, dialog


def test_run_command_prints_all_three_algorithms():
    console = make_console()
    assert main(["run", "--rounds", "20"], console) == 0
    text = output(console)
    for name in ("Python Random", "Xorshift", "WELL512a", "Time started", "Total time", "Why?"):
        assert name in text


def test_run_command_json_output():
    console = make_console()
    assert main(["--seed", "3", "run", "-r", "10", "-a", "xorshift", "--json"], console) == 0
    payload = json.loads(output(console))
    assert [row["algorithm"] for row in payload] == ["Xorshift"]
    assert payload[0]["rounds"] == 10
    assert payload[0]["total_ms"] > 0


@pytest.mark.parametrize("rounds", ["0", "10001", "ten", ""])
def test_run_command_warns_on_invalid_rounds(rounds):
    console = make_console()
    assert main(["run", "--rounds", rounds], console) == 2
    assert "Warning" in output(console)


def test_deal_shows_a_full_seeded_deck():
    first, second = make_console(), make_console()
    assert main(["--seed", "9", "deal"], first) == 0
    assert main(["--seed", "9", "deal"], second) == 0
    assert output(first) == output(second)
    assert sum(output(first).count(suit) for suit in "♠♥♦♣") == 52


def test_interactive_warns_when_rounds_are_missing_or_invalid():
    app, console, _ = make_app()
    assert app.handle("1")
    assert app.handle("rounds")
    assert app.handle("rounds 99999")
    assert app.handle("rounds 3.5")
    assert app.handle("bogus")
    text = output(console)
    assert text.count("Warning") == 5
    assert app.session.rounds is None


def test_interactive_runs_tests_and_fills_the_table():
    app, console, dialog = make_app()
    app.handle("rounds 25")
    app.handle("xor")
    assert list(app.session.results) == ["xorshift"]
    app.handle("all")
    assert set(app.session.results) == {"builtin", "xorshift", "well512a"}
    assert "Why?" in output(console)
    assert dialog.questions == []


def test_interactive_cancel_keeps_results():
    app, console, dialog = make_app(answer=False)
    app.handle("r 25")
    app.handle("2")
    app.handle("r 50")
    assert len(dialog.questions) == 1
    assert "Python Random" in dialog.questions[0] and "WELL512a" in dialog.questions[0]
    assert app.session.rounds == 25
    assert list(app.session.results) == ["xorshift"]
    assert "Cancelled" in output(console)


def test_interactive_ok_clears_results():
    app, _, dialog = make_app(answer=True)
    app.handle("r 25")
    app.handle("2")
    app.handle("r 50")
    assert len(dialog.questions) == 1
    assert app.session.rounds == 50
    assert app.session.results == {}


def test_interactive_clear_and_quit():
    app, _, _ = make_app()
    app.handle("r 5")
    app.handle("3")
    assert app.handle("clear")
    assert app.session.results == {}
    assert app.handle("help")
    assert not app.handle("quit")
    assert not app.handle("q")
