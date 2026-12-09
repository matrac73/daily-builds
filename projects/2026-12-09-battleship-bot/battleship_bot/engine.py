"""Single-player Battleship engine: a hidden fleet, a grid and the shots fired at it.

The engine knows nothing about chat, Discord or rendering. Coordinates are
zero-based ``(row, col)`` tuples; presentation layers translate to whatever
the player sees.
"""

from __future__ import annotations

import random
from dataclasses import dataclass
from enum import Enum

Coord = tuple[int, int]

DEFAULT_SIZE = 10
DEFAULT_FLEET: tuple[tuple[str, int], ...] = (
    ("Carrier", 5),
    ("Battleship", 4),
    ("Cruiser", 3),
    ("Submarine", 3),
    ("Destroyer", 2),
)

_PLACEMENT_ATTEMPTS = 200


class BattleshipError(ValueError):
    """Base class for every rule violation raised by the engine."""


class OutOfBoundsError(BattleshipError):
    """The targeted cell is outside the grid."""


class AlreadyShotError(BattleshipError):
    """The targeted cell has already been fired at."""


class GameOverError(BattleshipError):
    """An action was attempted on a game that is no longer in progress."""


class PlacementError(BattleshipError):
    """The fleet is invalid or cannot be placed on the grid."""


class Cell(Enum):
    """What a player is allowed to see of a single cell."""

    UNKNOWN = "unknown"
    MISS = "miss"
    HIT = "hit"
    SUNK = "sunk"
    SHIP = "ship"  # an untouched ship segment, only visible once the fleet is revealed


class Outcome(Enum):
    MISS = "miss"
    HIT = "hit"
    SUNK = "sunk"


class Status(Enum):
    IN_PROGRESS = "in_progress"
    WON = "won"
    SURRENDERED = "surrendered"


@dataclass(frozen=True)
class Ship:
    name: str
    cells: frozenset[Coord]

    def is_sunk(self, shots: set[Coord]) -> bool:
        return self.cells <= shots


@dataclass(frozen=True)
class ShotResult:
    coord: Coord
    outcome: Outcome
    ship: str | None
    """Name of the ship that was sunk, ``None`` unless ``outcome`` is ``SUNK``."""
    won: bool


class Board:
    """A square grid holding the hidden fleet and every shot fired so far."""

    def __init__(self, size: int, ships: list[Ship]) -> None:
        self.size = size
        self.ships = list(ships)
        self.shots: set[Coord] = set()
        self._ship_at: dict[Coord, Ship] = {}
        for ship in self.ships:
            for coord in ship.cells:
                if not self.in_bounds(coord):
                    raise PlacementError(f"{ship.name} is off the grid at {coord}")
                if coord in self._ship_at:
                    raise PlacementError(f"{ship.name} overlaps another ship at {coord}")
                self._ship_at[coord] = ship

    @classmethod
    def random(
        cls,
        rng: random.Random | None = None,
        size: int = DEFAULT_SIZE,
        fleet: tuple[tuple[str, int], ...] = DEFAULT_FLEET,
    ) -> Board:
        """Place ``fleet`` at random, horizontally or vertically, without overlap."""
        rng = rng or random.Random()
        for _ in range(_PLACEMENT_ATTEMPTS):
            ships = _try_place(rng, size, fleet)
            if ships is not None:
                return cls(size, ships)
        raise PlacementError(f"could not fit the fleet on a {size}x{size} grid")

    def in_bounds(self, coord: Coord) -> bool:
        row, col = coord
        return 0 <= row < self.size and 0 <= col < self.size

    def fire(self, coord: Coord) -> ShotResult:
        if not self.in_bounds(coord):
            raise OutOfBoundsError(f"{coord} is outside the {self.size}x{self.size} grid")
        if coord in self.shots:
            raise AlreadyShotError(f"{coord} was already fired at")
        self.shots.add(coord)
        ship = self._ship_at.get(coord)
        if ship is None:
            return ShotResult(coord, Outcome.MISS, None, False)
        if ship.is_sunk(self.shots):
            return ShotResult(coord, Outcome.SUNK, ship.name, self.all_sunk)
        return ShotResult(coord, Outcome.HIT, None, False)

    def cell(self, coord: Coord, reveal: bool = False) -> Cell:
        """State of a cell as seen by the player; ``reveal`` uncovers intact ships."""
        ship = self._ship_at.get(coord)
        if coord in self.shots:
            if ship is None:
                return Cell.MISS
            return Cell.SUNK if ship.is_sunk(self.shots) else Cell.HIT
        return Cell.SHIP if reveal and ship is not None else Cell.UNKNOWN

    @property
    def all_sunk(self) -> bool:
        return all(ship.is_sunk(self.shots) for ship in self.ships)

    @property
    def ships_remaining(self) -> int:
        return sum(not ship.is_sunk(self.shots) for ship in self.ships)

    @property
    def hits(self) -> int:
        return sum(coord in self._ship_at for coord in self.shots)


def _try_place(
    rng: random.Random, size: int, fleet: tuple[tuple[str, int], ...]
) -> list[Ship] | None:
    """One greedy placement pass; ``None`` if a ship ran out of free spots."""
    occupied: set[Coord] = set()
    ships = []
    for name, length in fleet:
        options = [
            cells
            for cells in _placements(size, length)
            if occupied.isdisjoint(cells)
        ]
        if not options:
            return None
        cells = rng.choice(options)
        occupied |= cells
        ships.append(Ship(name, cells))
    return ships


def _placements(size: int, length: int) -> list[frozenset[Coord]]:
    """Every straight in-bounds position for a ship of ``length`` cells."""
    if length < 1:
        raise PlacementError(f"ship length must be positive, got {length}")
    spans = range(size - length + 1)
    horizontal = [
        frozenset((row, col + i) for i in range(length))
        for row in range(size)
        for col in spans
    ]
    if length == 1:
        return horizontal
    vertical = [
        frozenset((row + i, col) for i in range(length))
        for col in range(size)
        for row in spans
    ]
    return horizontal + vertical


class Game:
    """Lifecycle of one match: shooting until the fleet is sunk or the player gives up."""

    def __init__(self, board: Board) -> None:
        self.board = board
        self.status = Status.IN_PROGRESS

    @classmethod
    def new(
        cls,
        rng: random.Random | None = None,
        size: int = DEFAULT_SIZE,
        fleet: tuple[tuple[str, int], ...] = DEFAULT_FLEET,
    ) -> Game:
        return cls(Board.random(rng, size, fleet))

    @property
    def shots_fired(self) -> int:
        return len(self.board.shots)

    @property
    def accuracy(self) -> float:
        """Share of shots that hit a ship, between 0 and 1."""
        return self.board.hits / self.shots_fired if self.shots_fired else 0.0

    def shoot(self, row: int, col: int) -> ShotResult:
        self._require_in_progress()
        result = self.board.fire((row, col))
        if result.won:
            self.status = Status.WON
        return result

    def surrender(self) -> None:
        self._require_in_progress()
        self.status = Status.SURRENDERED

    def _require_in_progress(self) -> None:
        if self.status is not Status.IN_PROGRESS:
            raise GameOverError("the game is over")
