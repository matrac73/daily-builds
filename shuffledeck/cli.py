"""Command-line interface: interactive panel, one-shot benchmark, and deal."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime
from typing import Callable, Sequence

from rich.console import Console, Group
from rich.panel import Panel
from rich.prompt import Prompt
from rich.table import Table
from rich.text import Text

from . import __version__
from .bench import MAX_ROUNDS, MIN_ROUNDS, BenchResult, RoundsError, analyse, parse_rounds, run_benchmark
from .deck import RED_SUITS, new_deck, shuffle
from .rng import ALGORITHMS, ALGORITHMS_BY_KEY, Algorithm
from .session import RoundsChange, Session

ALIASES: dict[str, str] = {
    "1": "builtin", "py": "builtin", "python": "builtin", "js": "builtin", "builtin": "builtin",
    "2": "xorshift", "xor": "xorshift", "xorshift": "xorshift",
    "3": "well512a", "well": "well512a", "well512a": "well512a",
}

HELP = """\
[bold]rounds N[/]   set the number of rounds, 1 to 10,000 (alias: [bold]r N[/])
[bold]1[/] | [bold]py[/]     run the Python Random test (the 'JS Random' button)
[bold]2[/] | [bold]xor[/]    run the Xorshift test
[bold]3[/] | [bold]well[/]   run the WELL512a test
[bold]all[/]        run every test that has not been run yet
[bold]clear[/]      empty the results table
[bold]help[/]       show this help
[bold]quit[/]       leave (alias: [bold]q[/])"""


def format_time(moment: datetime | None) -> str:
    return moment.strftime("%H:%M:%S.%f")[:-3] if moment else "—"


def format_ms(total_ms: float | None) -> str:
    return f"{total_ms:,.3f} ms" if total_ms is not None else "—"


def results_table(results: Sequence[BenchResult]) -> Table:
    table = Table(title="Results", title_justify="left")
    table.add_column("Algorithm", style="bold", no_wrap=True)
    table.add_column("Rounds", justify="right", no_wrap=True)
    table.add_column("Time started", no_wrap=True)
    table.add_column("Time ended", no_wrap=True)
    table.add_column("Total time", justify="right", no_wrap=True)
    table.add_column("Per sec", justify="right", no_wrap=True)
    best = min((r.total_ms for r in results), default=None)
    for result in results:
        style = "green" if len(results) > 1 and result.total_ms == best else None
        table.add_row(
            result.algorithm.name,
            f"{result.rounds:,}",
            format_time(result.started),
            format_time(result.ended),
            format_ms(result.total_ms),
            f"{result.shuffles_per_second:,.0f}",
            style=style,
        )
    if not results:
        table.add_row("[dim]no test run yet[/]", "", "", "", "", "")
    return table


def verdict_panel(results: Sequence[BenchResult]) -> Panel | None:
    verdict = analyse(list(results))
    if verdict is None:
        return None
    fastest, slowest = verdict.fastest, verdict.slowest
    body = Text.from_markup(
        f"[bold green]{fastest.algorithm.name}[/] is [bold]{verdict.speedup:.1f}x[/] faster than "
        f"[bold red]{slowest.algorithm.name}[/].\n\n"
        f"[green]{fastest.algorithm.name}[/]: {fastest.algorithm.notes}\n"
        f"[red]{slowest.algorithm.name}[/]: {slowest.algorithm.notes}"
    )
    return Panel(body, title="Why?", title_align="left", border_style="cyan")


def control_panel(session: Session) -> Panel:
    last = session.last_result
    grid = Table.grid(padding=(0, 2))
    grid.add_column(style="dim")
    grid.add_column()
    grid.add_row("Rounds", f"[bold]{session.rounds:,}[/]" if session.rounds else "[yellow]not set[/]")
    grid.add_row("Start time", format_time(last.started if last else None))
    grid.add_row("End time", format_time(last.ended if last else None))
    grid.add_row("Total time", format_ms(last.total_ms if last else None))
    buttons = "   ".join(
        f"[reverse] {index} [/] {'[dim]' if algo.key in session.results else '[bold]'}{algo.name}[/]"
        for index, algo in enumerate(ALGORITHMS, start=1)
    )
    title = f"Shuffle Deck — last test: {last.algorithm.name}" if last else "Shuffle Deck"
    return Panel(Group(grid, Text(), Text.from_markup(buttons)), title=title, title_align="left")


class InteractiveApp:
    """The interactive panel. ``handle`` processes one command line."""

    def __init__(self, console: Console, session: Session, confirm: Callable[[str], bool]) -> None:
        self.console = console
        self.session = session
        self.confirm = confirm

    def render(self) -> None:
        results = [r for algo in ALGORITHMS if (r := self.session.results.get(algo.key))]
        self.console.print(control_panel(self.session))
        self.console.print(results_table(results))
        if (panel := verdict_panel(results)) is not None:
            self.console.print(panel)

    def warn(self, message: str) -> None:
        self.console.print(f"[bold yellow]Warning:[/] {message}")

    def handle(self, line: str) -> bool:
        """Execute a command; return False when the user wants to quit."""
        command, _, argument = line.strip().partition(" ")
        command = command.lower()
        if command in {"q", "quit", "exit"}:
            return False
        try:
            if command in {"r", "rounds"}:
                self._set_rounds(argument)
            elif command in ALIASES:
                self._run([ALGORITHMS_BY_KEY[ALIASES[command]]])
            elif command == "all":
                self._run(self.session.remaining or list(ALGORITHMS))
            elif command == "clear":
                self.session.clear()
                self.render()
            elif command in {"h", "help", "?"}:
                self.console.print(Panel(HELP, title="Commands", title_align="left"))
            elif command:
                self.warn(f"Unknown command '{command}'. Type [bold]help[/] for the list.")
        except RoundsError as error:
            self.warn(str(error))
        return True

    def _set_rounds(self, argument: str) -> None:
        change = self.session.request_rounds(argument)
        if change is RoundsChange.NEEDS_CONFIRMATION:
            pending = ", ".join(algo.name for algo in self.session.remaining)
            question = (
                f"Not all tests have been run with {self.session.rounds:,} rounds "
                f"(missing: {pending}). Changing the rounds clears the results."
            )
            if self.confirm(question):
                self.session.confirm_rounds()
            else:
                self.session.cancel_rounds()
                self.console.print("[dim]Cancelled, nothing changed.[/]")
                return
        self.render()

    def _run(self, algorithms: Sequence[Algorithm]) -> None:
        for algorithm in algorithms:
            with self.console.status(f"Shuffling with {algorithm.name}…"):
                self.session.run(algorithm)
        self.render()


def run_interactive(console: Console, seed: int | None) -> int:
    def confirm(question: str) -> bool:
        console.print(Panel(question, title="Warning", title_align="left", border_style="yellow"))
        answer = Prompt.ask("Clear the results?", choices=["ok", "cancel"], default="cancel", console=console)
        return answer == "ok"

    app = InteractiveApp(console, Session(seed), confirm)
    app.render()
    console.print("[dim]Start with [bold]rounds 1000[/bold], then [bold]all[/bold]. Type [bold]help[/bold] for more.[/]")
    while True:
        try:
            line = console.input("[bold cyan]shuffle>[/] ")
        except (EOFError, KeyboardInterrupt):
            console.print()
            return 0
        if not app.handle(line):
            return 0


def run_once(console: Console, args: argparse.Namespace) -> int:
    try:
        rounds = parse_rounds(args.rounds)
    except RoundsError as error:
        console.print(f"[bold yellow]Warning:[/] {error}")
        return 2
    algorithms = [ALGORITHMS_BY_KEY[key] for key in dict.fromkeys(args.algo or ALGORITHMS_BY_KEY)]
    results = []
    for algorithm in algorithms:
        with console.status(f"Shuffling with {algorithm.name}…"):
            results.append(run_benchmark(algorithm, rounds, args.seed))
    if args.json:
        payload = [
            {
                "algorithm": r.algorithm.name,
                "rounds": r.rounds,
                "started": r.started.isoformat(timespec="milliseconds"),
                "ended": r.ended.isoformat(timespec="milliseconds"),
                "total_ms": round(r.total_ms, 3),
            }
            for r in results
        ]
        console.print_json(json.dumps(payload))
        return 0
    console.print(results_table(results))
    if (panel := verdict_panel(results)) is not None:
        console.print(panel)
    return 0


def run_deal(console: Console, args: argparse.Namespace) -> int:
    algorithm = ALGORITHMS_BY_KEY[args.algo]
    deck = new_deck()
    shuffle(deck, algorithm.factory(args.seed))
    lines = []
    for start in range(0, len(deck), 13):
        row = Text()
        for card in deck[start:start + 13]:
            row.append(f"{card:>4}", style="bold red" if card[-1] in RED_SUITS else "bold")
        lines.append(row)
    console.print(Panel(Group(*lines), title=f"Deck shuffled with {algorithm.name}", title_align="left", expand=False))
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="shuffledeck",
        description="Benchmark pseudorandom number generators by shuffling a deck of cards.",
    )
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    parser.add_argument("--seed", type=int, default=None, help="seed every generator for reproducible shuffles")
    commands = parser.add_subparsers(dest="command")

    run = commands.add_parser("run", help="run the benchmark once and print the results table")
    run.add_argument("-r", "--rounds", required=True, help=f"number of shuffles, {MIN_ROUNDS} to {MAX_ROUNDS:,}")
    run.add_argument("-a", "--algo", action="append", choices=list(ALGORITHMS_BY_KEY),
                     help="algorithm to run (repeatable, default: all three)")
    run.add_argument("--json", action="store_true", help="print machine-readable JSON instead of a table")

    deal = commands.add_parser("deal", help="shuffle one deck and show the cards")
    deal.add_argument("-a", "--algo", choices=list(ALGORITHMS_BY_KEY), default="xorshift")
    return parser


def main(argv: Sequence[str] | None = None, console: Console | None = None) -> int:
    args = build_parser().parse_args(argv)
    if console is None:
        # Card suits need UTF-8; legacy Windows pipes default to a code page.
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8")
        console = Console()
    if args.command == "run":
        return run_once(console, args)
    if args.command == "deal":
        return run_deal(console, args)
    return run_interactive(console, args.seed)
