"""Plain-text rendering of a board, for terminals and Discord code blocks."""

from __future__ import annotations

from .engine import Board, Cell

SYMBOLS = {
    Cell.UNKNOWN: ".",
    Cell.MISS: "o",
    Cell.HIT: "X",
    Cell.SUNK: "#",
    Cell.SHIP: "S",
}

LEGEND = ". unknown   o miss   X hit   # sunk"
REVEAL_LEGEND = LEGEND + "   S ship you never found"


def render_text(board: Board, reveal: bool = False) -> str:
    """Return the board as a monospace table with 1-based row and column labels."""
    width = len(str(board.size))
    header = " " * width + " " + " ".join(
        f"{col:>{width}}" for col in range(1, board.size + 1)
    )
    lines = [header]
    for row in range(board.size):
        cells = " ".join(
            f"{SYMBOLS[board.cell((row, col), reveal)]:>{width}}"
            for col in range(board.size)
        )
        lines.append(f"{row + 1:>{width}} {cells}")
    lines.append("")
    lines.append(REVEAL_LEGEND if reveal else LEGEND)
    return "\n".join(lines)
