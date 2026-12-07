"""State of an interactive benchmarking session (UI-independent).

Holds the current number of rounds and the results table, and implements the
rule from the app idea: changing the rounds while only some of the algorithms
have been run needs an explicit confirmation, because it clears the table.
"""

from __future__ import annotations

from enum import Enum

from .bench import BenchResult, RoundsError, parse_rounds, run_benchmark
from .rng import ALGORITHMS, Algorithm


class RoundsChange(Enum):
    APPLIED = "applied"
    UNCHANGED = "unchanged"
    NEEDS_CONFIRMATION = "needs_confirmation"


class Session:
    def __init__(self, seed: int | None = None) -> None:
        self.seed = seed
        self.rounds: int | None = None
        self.results: dict[str, BenchResult] = {}
        self.last_result: BenchResult | None = None
        self._pending_rounds: int | None = None

    @property
    def remaining(self) -> list[Algorithm]:
        """Algorithms not yet run with the current number of rounds."""
        return [algo for algo in ALGORITHMS if algo.key not in self.results]

    @property
    def is_partial(self) -> bool:
        """True when some, but not all, algorithms have been run."""
        return 0 < len(self.results) < len(ALGORITHMS)

    def request_rounds(self, text: str | None) -> RoundsChange:
        """Ask to change the number of rounds (raises RoundsError if invalid).

        Returns NEEDS_CONFIRMATION, leaving everything untouched, when tests
        are still missing; call :meth:`confirm_rounds` or :meth:`cancel_rounds`.
        """
        rounds = parse_rounds(text)
        if rounds == self.rounds:
            return RoundsChange.UNCHANGED
        if self.is_partial:
            self._pending_rounds = rounds
            return RoundsChange.NEEDS_CONFIRMATION
        self._apply(rounds)
        return RoundsChange.APPLIED

    def confirm_rounds(self) -> None:
        """'OK' in the warning dialog: clear the results, apply the new rounds."""
        if self._pending_rounds is None:
            raise RuntimeError("No pending rounds change to confirm.")
        self._apply(self._pending_rounds)

    def cancel_rounds(self) -> None:
        """'Cancel' in the warning dialog: keep rounds and results as they are."""
        self._pending_rounds = None

    def run(self, algorithm: Algorithm) -> BenchResult:
        if self.rounds is None:
            raise RoundsError("Please enter the number of rounds first.")
        result = run_benchmark(algorithm, self.rounds, self.seed)
        self.results[algorithm.key] = result
        self.last_result = result
        return result

    def clear(self) -> None:
        self.results.clear()
        self.last_result = None

    def _apply(self, rounds: int) -> None:
        self.rounds = rounds
        self._pending_rounds = None
        self.clear()
