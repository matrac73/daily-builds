import pytest

from shuffledeck.rng import ALGORITHMS, BuiltinRandom, Well512a, Xorshift32

MASK32 = 0xFFFFFFFF


def test_xorshift32_matches_known_sequence():
    # Reference values for Marsaglia's xorshift32 (13, 17, 5) seeded with 1.
    rng = Xorshift32(1)
    assert [rng.next_u32() for _ in range(4)] == [270369, 67634689, 2647435461, 307599695]


def test_xorshift32_never_starts_from_the_zero_fixed_point():
    rng = Xorshift32(0)
    assert rng.next_u32() != 0


def lomont_well512(state: list[int], index: int) -> tuple[int, int]:
    """Chris Lomont's independent formulation of WELL512a, used as an oracle."""
    a = state[index]
    c = state[(index + 13) & 15]
    b = (a ^ c ^ (a << 16) ^ (c << 15)) & MASK32
    c = state[(index + 9) & 15]
    c ^= c >> 11
    a = state[index] = b ^ c
    d = a ^ ((a << 5) & 0xDA442D24)
    index = (index + 15) & 15
    a = state[index]
    state[index] = (a ^ b ^ d ^ (a << 2) ^ (b << 18) ^ (c << 28)) & MASK32
    return state[index], index


def test_well512a_matches_reference_formulation():
    seed_words = [(i * 0x9E3779B9 + 0x1234567) & MASK32 for i in range(16)]
    rng = Well512a(list(seed_words))
    oracle_state, oracle_index = list(seed_words), 0
    for _ in range(1000):
        expected, oracle_index = lomont_well512(oracle_state, oracle_index)
        assert rng.next_u32() == expected


def test_well512a_rejects_bad_state():
    with pytest.raises(ValueError):
        Well512a([1, 2, 3])
    with pytest.raises(ValueError):
        Well512a([0] * 16)


@pytest.mark.parametrize("algorithm", ALGORITHMS, ids=lambda a: a.key)
def test_generators_are_reproducible_and_in_unit_interval(algorithm):
    first, second = algorithm.factory(42), algorithm.factory(42)
    values = [first.random() for _ in range(2000)]
    assert values == [second.random() for _ in range(2000)]
    assert all(0.0 <= value < 1.0 for value in values)
    assert len(set(values)) > 1990


@pytest.mark.parametrize("algorithm", ALGORITHMS, ids=lambda a: a.key)
def test_generators_are_roughly_uniform(algorithm):
    rng = algorithm.factory(7)
    buckets = [0] * 10
    draws = 50_000
    for _ in range(draws):
        buckets[int(rng.random() * 10)] += 1
    assert all(abs(count - draws / 10) < draws * 0.01 for count in buckets)


def test_unseeded_generators_differ():
    assert BuiltinRandom().random() != BuiltinRandom().random()
    assert Xorshift32().state != Xorshift32().state or Xorshift32().state != Xorshift32().state
