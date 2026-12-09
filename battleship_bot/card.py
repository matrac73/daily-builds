"""Graphical board card: a PNG drawn and encoded with the standard library only.

The image is a truecolour grid with numbered rows and columns. Each cell is a
coloured tile, with a marker on top for misses, hits and sunk ships.
"""

from __future__ import annotations

import struct
import zlib

from .engine import Board, Cell

CELL = 44  # pixel pitch of one grid cell, including its 1px border on each side
MARGIN = 40  # room for the row / column labels
PADDING = 12  # empty band on the right and bottom edges

BACKGROUND = bytes.fromhex("0f1b2d")
LABEL = bytes.fromhex("c9d6e2")
MARKER_MISS = bytes.fromhex("c9d6e2")
MARKER_HIT = bytes.fromhex("ffd166")
MARKER_SUNK = bytes.fromhex("ffd9d9")

TILE_COLORS = {
    Cell.UNKNOWN: bytes.fromhex("1d3b5c"),
    Cell.MISS: bytes.fromhex("1d3b5c"),
    Cell.HIT: bytes.fromhex("e4572e"),
    Cell.SUNK: bytes.fromhex("7a1f2b"),
    Cell.SHIP: bytes.fromhex("7d8a99"),
}

# 3x5 bitmap glyphs, row by row.
_DIGITS = {
    "0": "111101101101111",
    "1": "010110010010111",
    "2": "111001111100111",
    "3": "111001111001111",
    "4": "101101111001001",
    "5": "111100111001111",
    "6": "111100111101111",
    "7": "111001001001001",
    "8": "111101111101111",
    "9": "111101111001111",
}
_GLYPH_W, _GLYPH_H, _SCALE = 3, 5, 3

_PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


def image_side(size: int) -> int:
    """Width (and height) in pixels of the card for a ``size`` x ``size`` board."""
    return MARGIN + size * CELL + PADDING


def tile_origin(row: int, col: int) -> tuple[int, int]:
    """Top-left ``(x, y)`` pixel of the coloured tile for a zero-based cell."""
    return MARGIN + col * CELL + 1, MARGIN + row * CELL + 1


def render_png(board: Board, reveal: bool = False) -> bytes:
    """Draw the board as seen by the player and return the encoded PNG."""
    side = image_side(board.size)
    canvas = _Canvas(side, side, BACKGROUND)
    for index in range(board.size):
        center = MARGIN + index * CELL + CELL // 2
        canvas.number(center, MARGIN // 2, index + 1, LABEL)
        canvas.number(MARGIN // 2, center, index + 1, LABEL)
    for row in range(board.size):
        for col in range(board.size):
            _draw_tile(canvas, row, col, board.cell((row, col), reveal))
    return canvas.to_png()


def _draw_tile(canvas: _Canvas, row: int, col: int, state: Cell) -> None:
    x, y = tile_origin(row, col)
    tile = CELL - 2
    canvas.rect(x, y, tile, tile, TILE_COLORS[state])
    cx, cy = x + tile // 2, y + tile // 2
    if state is Cell.MISS:
        canvas.disc(cx, cy, 6, MARKER_MISS)
    elif state is Cell.HIT:
        canvas.disc(cx, cy, 9, MARKER_HIT)
    elif state is Cell.SUNK:
        canvas.cross(cx, cy, 11, MARKER_SUNK)


class _Canvas:
    """A minimal RGB raster: one ``bytearray`` per scanline."""

    def __init__(self, width: int, height: int, color: bytes) -> None:
        self.width = width
        self.height = height
        self.rows = [bytearray(color * width) for _ in range(height)]

    def rect(self, x: int, y: int, width: int, height: int, color: bytes) -> None:
        span = color * width
        for row in self.rows[y : y + height]:
            row[x * 3 : (x + width) * 3] = span

    def disc(self, cx: int, cy: int, radius: int, color: bytes) -> None:
        for dy in range(-radius, radius + 1):
            half = int((radius * radius - dy * dy) ** 0.5)
            self.rect(cx - half, cy + dy, 2 * half + 1, 1, color)

    def cross(self, cx: int, cy: int, reach: int, color: bytes) -> None:
        for offset in range(-reach, reach + 1):
            self.rect(cx + offset - 1, cy + offset - 1, 3, 3, color)
            self.rect(cx + offset - 1, cy - offset - 1, 3, 3, color)

    def number(self, cx: int, cy: int, value: int, color: bytes) -> None:
        """Draw ``value`` in the bitmap font, centred on ``(cx, cy)``."""
        digits = str(value)
        advance = (_GLYPH_W + 1) * _SCALE
        x = cx - (len(digits) * advance - _SCALE) // 2
        y = cy - _GLYPH_H * _SCALE // 2
        for digit in digits:
            for index, bit in enumerate(_DIGITS[digit]):
                if bit == "1":
                    gx, gy = index % _GLYPH_W, index // _GLYPH_W
                    self.rect(x + gx * _SCALE, y + gy * _SCALE, _SCALE, _SCALE, color)
            x += advance

    def to_png(self) -> bytes:
        header = struct.pack(">IIBBBBB", self.width, self.height, 8, 2, 0, 0, 0)
        scanlines = b"".join(b"\x00" + row for row in self.rows)  # filter type 0
        return (
            _PNG_SIGNATURE
            + _chunk(b"IHDR", header)
            + _chunk(b"IDAT", zlib.compress(scanlines, 9))
            + _chunk(b"IEND", b"")
        )


def _chunk(kind: bytes, data: bytes) -> bytes:
    checksum = zlib.crc32(kind + data)
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", checksum)
