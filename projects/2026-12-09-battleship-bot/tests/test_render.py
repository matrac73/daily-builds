import struct
import zlib

from battleship_bot.card import (
    BACKGROUND,
    MARKER_HIT,
    MARKER_MISS,
    MARKER_SUNK,
    TILE_COLORS,
    image_side,
    render_png,
    tile_origin,
)
from battleship_bot.engine import Board, Cell
from battleship_bot.render import render_text


def decode_png(data: bytes) -> tuple[int, int, list[bytes]]:
    """Decode the subset of PNG the card uses: 8-bit RGB, unfiltered scanlines."""
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    chunks = {}
    offset = 8
    while offset < len(data):
        (length,) = struct.unpack(">I", data[offset : offset + 4])
        kind = data[offset + 4 : offset + 8]
        body = data[offset + 8 : offset + 8 + length]
        (checksum,) = struct.unpack(">I", data[offset + 8 + length : offset + 12 + length])
        assert checksum == zlib.crc32(kind + body)
        chunks[kind] = body
        offset += 12 + length
    assert list(chunks) == [b"IHDR", b"IDAT", b"IEND"]

    width, height, depth, color_type, *_ = struct.unpack(">IIBBBBB", chunks[b"IHDR"])
    assert (depth, color_type) == (8, 2)
    raw = zlib.decompress(chunks[b"IDAT"])
    stride = 1 + width * 3
    assert len(raw) == stride * height
    rows = [raw[y * stride : (y + 1) * stride] for y in range(height)]
    assert all(row[0] == 0 for row in rows)
    return width, height, [row[1:] for row in rows]


def pixel(rows: list[bytes], x: int, y: int) -> bytes:
    return rows[y][x * 3 : x * 3 + 3]


def tile_corner(rows, row, col):
    x, y = tile_origin(row, col)
    return pixel(rows, x + 2, y + 2)


def tile_center(rows, row, col):
    x, y = tile_origin(row, col)
    return pixel(rows, x + 21, y + 21)


def played(board: Board) -> Board:
    """One miss in open water, the Patrol sunk, the Dinghy left untouched."""
    board.fire((2, 2))
    board.fire((0, 0))
    board.fire((0, 1))
    return board


def test_text_board_of_a_new_game_is_all_unknown(small_board):
    assert render_text(small_board).splitlines()[:5] == [
        "  1 2 3 4",
        "1 . . . .",
        "2 . . . .",
        "3 . . . .",
        "4 . . . .",
    ]


def test_text_board_shows_hits_misses_and_sunk_ships(small_board):
    small_board.fire((2, 2))
    small_board.fire((3, 3))
    small_board.fire((0, 0))

    assert render_text(small_board).splitlines()[:5] == [
        "  1 2 3 4",
        "1 X . . .",
        "2 . . . .",
        "3 . . o .",
        "4 . . . #",
    ]


def test_text_board_reveals_remaining_ships_on_request(small_board):
    small_board.fire((0, 0))

    lines = render_text(small_board, reveal=True).splitlines()
    assert lines[1] == "1 X S . ."
    assert lines[4] == "4 . . . S"
    assert "S ship" in lines[-1]
    assert "S" not in render_text(small_board)


def test_text_board_stays_aligned_with_two_digit_labels():
    lines = render_text(Board.random()).splitlines()[:11]

    assert lines[0] == "    1  2  3  4  5  6  7  8  9 10"
    assert lines[1].startswith(" 1  .")
    assert lines[10].startswith("10  .")
    assert len({len(line) for line in lines}) == 1


def test_card_is_a_valid_square_png(small_board):
    width, height, rows = decode_png(render_png(small_board))

    assert width == height == image_side(4)
    assert pixel(rows, 0, 0) == BACKGROUND
    assert pixel(rows, width - 1, height - 1) == BACKGROUND


def test_card_colours_each_tile_by_state(small_board):
    _, _, rows = decode_png(render_png(played(small_board)))

    assert tile_corner(rows, 2, 2) == TILE_COLORS[Cell.MISS]
    assert tile_center(rows, 2, 2) == MARKER_MISS
    assert tile_corner(rows, 0, 0) == TILE_COLORS[Cell.SUNK]
    assert tile_center(rows, 0, 0) == MARKER_SUNK
    assert tile_corner(rows, 1, 1) == TILE_COLORS[Cell.UNKNOWN]
    assert tile_center(rows, 1, 1) == TILE_COLORS[Cell.UNKNOWN]


def test_card_marks_a_hit_on_a_ship_still_afloat(small_board):
    small_board.fire((0, 0))
    _, _, rows = decode_png(render_png(small_board))

    assert tile_corner(rows, 0, 0) == TILE_COLORS[Cell.HIT]
    assert tile_center(rows, 0, 0) == MARKER_HIT


def test_card_hides_intact_ships_unless_revealed(small_board):
    _, _, hidden = decode_png(render_png(small_board))
    _, _, revealed = decode_png(render_png(small_board, reveal=True))

    assert tile_center(hidden, 3, 3) == TILE_COLORS[Cell.UNKNOWN]
    assert tile_center(revealed, 3, 3) == TILE_COLORS[Cell.SHIP]


def test_card_draws_row_and_column_labels(small_board):
    _, _, rows = decode_png(render_png(small_board))
    first_tile_x, first_tile_y = tile_origin(0, 0)

    top_band = b"".join(rows[: first_tile_y - 1])
    left_band = b"".join(row[: (first_tile_x - 1) * 3] for row in rows)
    assert top_band != BACKGROUND * (len(top_band) // 3)
    assert left_band != BACKGROUND * (len(left_band) // 3)


def test_full_size_card_renders():
    width, height, _ = decode_png(render_png(Board.random(), reveal=True))
    assert width == height == image_side(10)
