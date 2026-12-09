import random

import pytest

from battleship_bot.engine import (
    DEFAULT_FLEET,
    DEFAULT_SIZE,
    AlreadyShotError,
    Board,
    Cell,
    Game,
    GameOverError,
    Outcome,
    OutOfBoundsError,
    PlacementError,
    Ship,
    Status,
)


@pytest.mark.parametrize("seed", range(25))
def test_random_board_places_the_whole_fleet_without_overlap(seed):
    board = Board.random(random.Random(seed))

    assert [(ship.name, len(ship.cells)) for ship in board.ships] == list(DEFAULT_FLEET)
    occupied = [coord for ship in board.ships for coord in ship.cells]
    assert len(occupied) == len(set(occupied))
    assert all(board.in_bounds(coord) for coord in occupied)


@pytest.mark.parametrize("seed", range(25))
def test_random_ships_are_straight_and_contiguous(seed):
    for ship in Board.random(random.Random(seed)).ships:
        rows = sorted({row for row, _ in ship.cells})
        cols = sorted({col for _, col in ship.cells})
        assert len(rows) == 1 or len(cols) == 1
        line = cols if len(rows) == 1 else rows
        assert line == list(range(line[0], line[0] + len(ship.cells)))


def test_same_seed_gives_the_same_board():
    first = Board.random(random.Random(7))
    second = Board.random(random.Random(7))
    assert first.ships == second.ships


def test_random_board_fills_a_grid_exactly():
    board = Board.random(random.Random(1), size=2, fleet=(("A", 2), ("B", 2)))
    assert {coord for ship in board.ships for coord in ship.cells} == {
        (0, 0), (0, 1), (1, 0), (1, 1)
    }


def test_fleet_too_big_for_the_grid_is_rejected():
    with pytest.raises(PlacementError):
        Board.random(random.Random(1), size=2, fleet=(("Carrier", 5),))
    with pytest.raises(PlacementError):
        Board.random(random.Random(1), size=2, fleet=(("A", 2), ("B", 2), ("C", 1)))


def test_board_rejects_overlapping_or_off_grid_ships():
    with pytest.raises(PlacementError):
        Board(4, [Ship("A", frozenset({(0, 0)})), Ship("B", frozenset({(0, 0)}))])
    with pytest.raises(PlacementError):
        Board(4, [Ship("A", frozenset({(0, 4)}))])


def test_miss_hit_and_sunk_outcomes(small_board):
    miss = small_board.fire((2, 2))
    assert (miss.outcome, miss.ship, miss.won) == (Outcome.MISS, None, False)

    hit = small_board.fire((0, 0))
    assert (hit.outcome, hit.ship, hit.won) == (Outcome.HIT, None, False)

    sunk = small_board.fire((0, 1))
    assert (sunk.outcome, sunk.ship, sunk.won) == (Outcome.SUNK, "Patrol", False)
    assert small_board.ships_remaining == 1
    assert small_board.hits == 2


def test_sinking_the_last_ship_wins(small_board):
    small_board.fire((0, 0))
    small_board.fire((0, 1))
    final = small_board.fire((3, 3))

    assert (final.outcome, final.ship, final.won) == (Outcome.SUNK, "Dinghy", True)
    assert small_board.all_sunk


@pytest.mark.parametrize("coord", [(-1, 0), (0, -1), (4, 0), (0, 4)])
def test_shots_outside_the_grid_are_rejected(small_board, coord):
    with pytest.raises(OutOfBoundsError):
        small_board.fire(coord)
    assert small_board.shots == set()


def test_repeated_shot_is_rejected(small_board):
    small_board.fire((1, 1))
    with pytest.raises(AlreadyShotError):
        small_board.fire((1, 1))
    assert len(small_board.shots) == 1


def test_cell_states_hide_ships_until_revealed(small_board):
    small_board.fire((0, 0))
    small_board.fire((1, 0))

    assert small_board.cell((0, 0)) is Cell.HIT
    assert small_board.cell((1, 0)) is Cell.MISS
    assert small_board.cell((0, 1)) is Cell.UNKNOWN
    assert small_board.cell((0, 1), reveal=True) is Cell.SHIP
    assert small_board.cell((2, 2), reveal=True) is Cell.UNKNOWN

    small_board.fire((0, 1))
    assert small_board.cell((0, 0)) is Cell.SUNK
    assert small_board.cell((0, 1)) is Cell.SUNK


def test_game_tracks_shots_accuracy_and_victory(small_board):
    game = Game(small_board)
    assert game.accuracy == 0.0

    game.shoot(2, 2)
    game.shoot(0, 0)
    assert game.shots_fired == 2
    assert game.accuracy == 0.5
    assert game.status is Status.IN_PROGRESS

    game.shoot(0, 1)
    game.shoot(3, 3)
    assert game.status is Status.WON
    with pytest.raises(GameOverError):
        game.shoot(1, 1)


def test_surrender_ends_the_game(small_board):
    game = Game(small_board)
    game.surrender()

    assert game.status is Status.SURRENDERED
    with pytest.raises(GameOverError):
        game.shoot(0, 0)
    with pytest.raises(GameOverError):
        game.surrender()


def test_new_game_uses_the_classic_setup():
    game = Game.new(random.Random(3))
    assert game.board.size == DEFAULT_SIZE
    assert game.board.ships_remaining == len(DEFAULT_FLEET)
