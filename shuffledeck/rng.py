"""Pseudorandom number generators compared by the benchmark.

Every generator exposes the same tiny interface: ``random()`` returns a float
in ``[0, 1)``, mirroring JavaScript's ``Math.random()``. Xorshift and WELL512a
additionally expose ``next_u32()``, the raw 32-bit output of the algorithm.
"""

from __future__ import annotations

import random as _stdlib_random
from dataclasses import dataclass
from typing import Callable, Protocol

_MASK32 = 0xFFFFFFFF
_U32_TO_UNIT = 1.0 / 4294967296.0  # 2**-32, the FACT constant of WELL512a.c


class Generator(Protocol):
    def random(self) -> float:
        """Return the next float in [0, 1)."""
        ...


def _splitmix32_stream(seed: int):
    """Yield well-mixed 32-bit words derived from ``seed`` (used for seeding)."""
    state = seed & _MASK32
    while True:
        state = (state + 0x9E3779B9) & _MASK32
        z = state
        z = ((z ^ (z >> 16)) * 0x85EBCA6B) & _MASK32
        z = ((z ^ (z >> 13)) * 0xC2B2AE35) & _MASK32
        yield z ^ (z >> 16)


class BuiltinRandom:
    """The platform generator: CPython's Mersenne Twister, implemented in C.

    This is the Python counterpart of the 'JS Random' button (``Math.random``).
    """

    def __init__(self, seed: int | None = None) -> None:
        self.random = _stdlib_random.Random(seed).random


class Xorshift32:
    """Marsaglia's 32-bit Xorshift generator with the (13, 17, 5) triple."""

    def __init__(self, seed: int | None = None) -> None:
        state = _resolve_seed(seed) & _MASK32
        # The all-zero state is a fixed point of xorshift and must be avoided.
        self.state = state or 0x9E3779B9

    def next_u32(self) -> int:
        x = self.state
        x ^= (x << 13) & _MASK32
        x ^= x >> 17
        x ^= (x << 5) & _MASK32
        self.state = x
        return x

    def random(self) -> float:
        return self.next_u32() * _U32_TO_UNIT


class Well512a:
    """WELL512a by Panneton, L'Ecuyer and Matsumoto (port of WELL512a.c).

    The state is 16 words of 32 bits (512 bits), giving a period of 2**512 - 1.
    """

    def __init__(self, seed: int | list[int] | None = None) -> None:
        if isinstance(seed, list):
            if len(seed) != 16:
                raise ValueError("WELL512a needs exactly 16 state words")
            self.state = [word & _MASK32 for word in seed]
        else:
            words = _splitmix32_stream(_resolve_seed(seed))
            self.state = [next(words) for _ in range(16)]
        if not any(self.state):
            raise ValueError("WELL512a state must not be all zeros")
        self.index = 0

    def next_u32(self) -> int:
        state = self.state
        i = self.index
        z0 = state[(i + 15) & 15]
        v0 = state[i]
        vm1 = state[(i + 13) & 15]
        vm2 = state[(i + 9) & 15]
        z1 = (v0 ^ (v0 << 16) ^ vm1 ^ (vm1 << 15)) & _MASK32
        z2 = vm2 ^ (vm2 >> 11)
        new_v1 = z1 ^ z2
        state[i] = new_v1
        i = (i + 15) & 15
        result = (
            z0 ^ (z0 << 2)
            ^ z1 ^ (z1 << 18)
            ^ (z2 << 28)
            ^ new_v1 ^ ((new_v1 << 5) & 0xDA442D24)
        ) & _MASK32
        state[i] = result
        self.index = i
        return result

    def random(self) -> float:
        return self.next_u32() * _U32_TO_UNIT


def _resolve_seed(seed: int | None) -> int:
    if seed is None:
        return _stdlib_random.SystemRandom().getrandbits(32)
    return seed


@dataclass(frozen=True)
class Algorithm:
    """A selectable algorithm: the 'button' of the original app idea."""

    key: str
    name: str
    factory: Callable[[int | None], Generator]
    notes: str


ALGORITHMS: tuple[Algorithm, ...] = (
    Algorithm(
        key="builtin",
        name="Python Random",
        factory=BuiltinRandom,
        notes=(
            "random.random() is the Mersenne Twister compiled to C: each draw is "
            "a single native call, so the interpreter does almost no work."
        ),
    ),
    Algorithm(
        key="xorshift",
        name="Xorshift",
        factory=Xorshift32,
        notes=(
            "Only three shift/xor steps on one word, but each step is interpreted "
            "bytecode on arbitrary-precision ints that must be masked to 32 bits."
        ),
    ),
    Algorithm(
        key="well512a",
        name="WELL512a",
        factory=Well512a,
        notes=(
            "Better statistical quality from a 512-bit state, paid for with four "
            "list reads, two list writes and about twenty bit operations per draw."
        ),
    ),
)

ALGORITHMS_BY_KEY: dict[str, Algorithm] = {algo.key: algo for algo in ALGORITHMS}
