"""A standard 52-card deck and a generator-agnostic Fisher-Yates shuffle."""

from __future__ import annotations

from typing import MutableSequence, TypeVar

from .rng import Generator

RANKS = ("A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K")
SUITS = ("♠", "♥", "♦", "♣")
RED_SUITS = frozenset({"♥", "♦"})

T = TypeVar("T")


def new_deck() -> list[str]:
    """Return a fresh deck in factory order (spades A..K, hearts A..K, ...)."""
    return [f"{rank}{suit}" for suit in SUITS for rank in RANKS]


def shuffle(items: MutableSequence[T], rng: Generator) -> None:
    """Shuffle ``items`` in place with the Fisher-Yates (Durstenfeld) algorithm.

    Uses exactly ``len(items) - 1`` draws from ``rng``.
    """
    draw = rng.random
    for i in range(len(items) - 1, 0, -1):
        j = int(draw() * (i + 1))
        items[i], items[j] = items[j], items[i]
