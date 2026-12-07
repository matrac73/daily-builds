"""Performance evaluation: time N deck shuffles driven by one generator."""

from __future__ import annotations

import time
from dataclasses import dataclass
from datetime import datetime

from .deck import new_deck, shuffle
from .rng import Algorithm

MIN_ROUNDS = 1
MAX_ROUNDS = 10_000


class RoundsError(ValueError):
    """The number of rounds is missing, not an integer, or out of range."""


def parse_rounds(text: str | None) -> int:
    """Validate user input and return the number of rounds.

    Raises :class:`RoundsError` with a user-facing message otherwise.
    """
    cleaned = (text or "").strip()
    if not cleaned:
        raise RoundsError("Please enter the number of rounds.")
    try:
        rounds = int(cleaned)
    except ValueError:
        raise RoundsError(f"'{cleaned}' is not a valid integer.") from None
    if not MIN_ROUNDS <= rounds <= MAX_ROUNDS:
        raise RoundsError(
            f"Rounds must be between {MIN_ROUNDS:,} and {MAX_ROUNDS:,} (got {rounds:,})."
        )
    return rounds


@dataclass(frozen=True)
class BenchResult:
    algorithm: Algorithm
    rounds: int
    started: datetime
    ended: datetime
    total_ms: float

    @property
    def shuffles_per_second(self) -> float:
        return self.rounds / (self.total_ms / 1000) if self.total_ms else float("inf")


def run_benchmark(algorithm: Algorithm, rounds: int, seed: int | None = None) -> BenchResult:
    """Shuffle a 52-card deck ``rounds`` times and measure how long it takes.

    Wall-clock timestamps are recorded for display; the duration comes from the
    monotonic high-resolution ``perf_counter_ns`` clock.
    """
    if not MIN_ROUNDS <= rounds <= MAX_ROUNDS:
        raise RoundsError(f"Rounds must be between {MIN_ROUNDS:,} and {MAX_ROUNDS:,}.")
    rng = algorithm.factory(seed)
    deck = new_deck()

    started = datetime.now()
    tick = time.perf_counter_ns()
    for _ in range(rounds):
        shuffle(deck, rng)
    elapsed_ns = time.perf_counter_ns() - tick
    ended = datetime.now()

    return BenchResult(algorithm, rounds, started, ended, elapsed_ns / 1_000_000)


@dataclass(frozen=True)
class Verdict:
    fastest: BenchResult
    slowest: BenchResult

    @property
    def speedup(self) -> float:
        if not self.fastest.total_ms:
            return float("inf")
        return self.slowest.total_ms / self.fastest.total_ms


def analyse(results: list[BenchResult]) -> Verdict | None:
    """Compare results; needs at least two different algorithms."""
    if len({result.algorithm.key for result in results}) < 2:
        return None
    ordered = sorted(results, key=lambda result: result.total_ms)
    return Verdict(fastest=ordered[0], slowest=ordered[-1])
