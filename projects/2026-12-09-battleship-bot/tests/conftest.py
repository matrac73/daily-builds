import pytest

from battleship_bot.engine import Board, Ship


@pytest.fixture
def small_board() -> Board:
    """A 4x4 board with a 2-cell ship on the top row and a 1-cell ship in a corner.

        1 2 3 4
      1 P P . .
      2 . . . .
      3 . . . .
      4 . . . D
    """
    return Board(
        4,
        [
            Ship("Patrol", frozenset({(0, 0), (0, 1)})),
            Ship("Dinghy", frozenset({(3, 3)})),
        ],
    )
