import random

import pytest

from battleship_bot.commands import HELP_TEXT, NO_GAME, SHOOT_USAGE, BattleshipBot
from battleship_bot.engine import Cell


@pytest.fixture
def bot() -> BattleshipBot:
    return BattleshipBot(random.Random(42))


def started(bot: BattleshipBot, player: str = "ann"):
    """Start a game and return its board (the fleet layout is known to the test)."""
    return bot.handle(player, "bb start").board


def ship_cells(board):
    return sorted(coord for ship in board.ships for coord in ship.cells)


def water_cell(board):
    occupied = set(ship_cells(board))
    return next(
        (row, col)
        for row in range(board.size)
        for col in range(board.size)
        if (row, col) not in occupied
    )


def shoot(bot, coord, player="ann"):
    row, col = coord
    return bot.handle(player, f"bb shoot {row + 1},{col + 1}")


@pytest.mark.parametrize("text", ["hello", "", "   ", "bbq start", "start", "abb help"])
def test_messages_without_the_prefix_are_ignored(bot, text):
    assert bot.handle("ann", text) is None


@pytest.mark.parametrize("text", ["bb help", "BB HELP", "  bb   help  ", "bb"])
def test_help_shows_the_rules(bot, text):
    reply = bot.handle("ann", text)
    assert reply.message == HELP_TEXT
    assert reply.board is None
    for command in ("bb start", "bb shoot r,c", "bb surrender"):
        assert command in reply.message


def test_unknown_command_points_to_help(bot):
    reply = bot.handle("ann", "bb dance")
    assert "bb help" in reply.message
    assert reply.board is None


def test_start_creates_a_fresh_hidden_board(bot):
    reply = bot.handle("ann", "bb start")

    assert "New game" in reply.message
    assert reply.board.shots == set()
    assert not reply.reveal


def test_start_does_not_replace_a_game_in_progress(bot):
    board = started(bot)
    reply = bot.handle("ann", "bb start")

    assert "already" in reply.message
    assert reply.board is board


@pytest.mark.parametrize("command", ["bb shoot 1,1", "bb board", "bb surrender"])
def test_commands_that_need_a_game_say_so(bot, command):
    assert bot.handle("ann", command).message == NO_GAME


def test_shoot_reports_a_miss_and_shows_the_board(bot):
    board = started(bot)
    target = water_cell(board)
    reply = shoot(bot, target)

    assert "Miss" in reply.message
    assert "Shots: 1 · Hits: 0 · 5 ships left" in reply.message
    assert reply.board.cell(target) is Cell.MISS


def test_shoot_reports_a_hit_then_a_sunk_ship(bot):
    board = started(bot)
    destroyer = next(ship for ship in board.ships if ship.name == "Destroyer")
    first, second = sorted(destroyer.cells)

    hit = shoot(bot, first)
    assert "Hit" in hit.message and "sank" not in hit.message

    sunk = shoot(bot, second)
    assert "you sank the Destroyer" in sunk.message
    assert "4 ships left" in sunk.message


@pytest.mark.parametrize(
    "argument", ["3,7", "3 7", "3, 7", " 3 ,7 ", "3\t7"]
)
def test_shoot_accepts_flexible_coordinate_spacing(bot, argument):
    board = started(bot)
    bot.handle("ann", f"bb shoot {argument}")
    assert board.shots == {(2, 6)}


@pytest.mark.parametrize(
    "argument", ["", "3", "3,", "a,b", "3,7,1", "3;7", "-1,2", "1.5,2", "37"]
)
def test_malformed_coordinates_show_the_usage(bot, argument):
    board = started(bot)
    reply = bot.handle("ann", f"bb shoot {argument}")

    assert reply.message == SHOOT_USAGE
    assert board.shots == set()


@pytest.mark.parametrize("argument", ["0,1", "1,0", "11,1", "1,11", "9999,9999"])
def test_out_of_range_coordinates_are_refused(bot, argument):
    board = started(bot)
    reply = bot.handle("ann", f"bb shoot {argument}")

    assert "1 to 10" in reply.message
    assert board.shots == set()


def test_shooting_the_same_cell_twice_is_refused(bot):
    board = started(bot)
    bot.handle("ann", "bb shoot 5,5")
    reply = bot.handle("ann", "bb shoot 5,5")

    assert "already fired at 5,5" in reply.message
    assert len(board.shots) == 1


def test_sinking_the_last_ship_congratulates_and_ends_the_game(bot):
    board = started(bot)
    replies = [shoot(bot, coord) for coord in ship_cells(board)]

    final = replies[-1]
    assert "Congratulations" in final.message
    assert "17 shots" in final.message and "100% accuracy" in final.message
    assert final.board.all_sunk
    assert all("Congratulations" not in reply.message for reply in replies[:-1])
    assert bot.handle("ann", "bb board").message == NO_GAME


def test_a_new_game_can_start_after_a_win(bot):
    board = started(bot)
    for coord in ship_cells(board):
        shoot(bot, coord)

    rematch = bot.handle("ann", "bb start")
    assert "New game" in rematch.message
    assert rematch.board is not board


def test_board_command_shows_progress_without_firing(bot):
    board = started(bot)
    shoot(bot, water_cell(board))
    reply = bot.handle("ann", "bb board")

    assert reply.message == "Shots: 1 · Hits: 0 · 5 ships left"
    assert reply.board is board
    assert len(board.shots) == 1


def test_surrender_reveals_the_fleet_and_ends_the_game(bot):
    board = started(bot)
    shoot(bot, ship_cells(board)[0])
    reply = bot.handle("ann", "bb surrender")

    assert "surrendered after 1 shot" in reply.message
    assert "5 ships still afloat" in reply.message
    assert reply.reveal and reply.board is board
    assert bot.handle("ann", "bb shoot 1,1").message == NO_GAME


def test_each_player_has_an_independent_game(bot):
    ann_board = started(bot, "ann")
    bob_board = started(bot, "bob")
    bot.handle("ann", "bb shoot 1,1")

    assert ann_board is not bob_board
    assert ann_board.shots == {(0, 0)}
    assert bob_board.shots == set()

    bot.handle("ann", "bb surrender")
    assert bot.handle("bob", "bb board").board is bob_board
