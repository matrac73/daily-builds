from collections import Counter

import pytest

from shuffledeck.deck import new_deck, shuffle
from shuffledeck.rng import ALGORITHMS


class ScriptedRandom:
    """Returns pre-set floats, to pin down the exact Fisher-Yates behaviour."""

    def __init__(self, values):
        self.values = iter(values)
        self.calls = 0

    def random(self):
        self.calls += 1
        return next(self.values)


def test_new_deck_has_52_unique_cards():
    deck = new_deck()
    assert len(deck) == 52
    assert len(set(deck)) == 52
    assert deck[0] == "A♠" and deck[-1] == "K♣"


def test_shuffle_follows_fisher_yates():
    items = ["a", "b", "c", "d"]
    # i=3 -> j=int(0.0*4)=0 ; i=2 -> j=int(0.5*3)=1 ; i=1 -> j=int(0.99*2)=1
    rng = ScriptedRandom([0.0, 0.5, 0.99])
    shuffle(items, rng)
    assert items == ["d", "c", "b", "a"]
    assert rng.calls == 3


def test_shuffle_handles_trivial_sequences():
    rng = ScriptedRandom([])
    empty, single = [], ["x"]
    shuffle(empty, rng)
    shuffle(single, rng)
    assert (empty, single, rng.calls) == ([], ["x"], 0)


@pytest.mark.parametrize("algorithm", ALGORITHMS, ids=lambda a: a.key)
def test_shuffle_is_a_permutation_and_deterministic(algorithm):
    first, second = new_deck(), new_deck()
    shuffle(first, algorithm.factory(123))
    shuffle(second, algorithm.factory(123))
    assert first == second
    assert first != new_deck()
    assert sorted(first) == sorted(new_deck())


@pytest.mark.parametrize("algorithm", ALGORITHMS, ids=lambda a: a.key)
def test_shuffle_is_unbiased_on_three_cards(algorithm):
    rng = algorithm.factory(2026)
    trials = 30_000
    counts = Counter()
    for _ in range(trials):
        cards = [1, 2, 3]
        shuffle(cards, rng)
        counts[tuple(cards)] += 1
    assert len(counts) == 6
    assert all(abs(count - trials / 6) < trials * 0.01 for count in counts.values())
