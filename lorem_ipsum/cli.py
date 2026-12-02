"""Command-line interface: ``python -m lorem_ipsum 3 --copy``."""

from __future__ import annotations

import argparse
import sys

from .clipboard import ClipboardError, copy
from .generator import FORMATS, MAX_COUNT, UNITS, generate, random_seed, render


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="lorem-ipsum",
        description="Generate lorem ipsum placeholder text.",
    )
    parser.add_argument(
        "count", nargs="?", type=int, default=5,
        help=f"how many units to generate, 1-{MAX_COUNT} (default: 5)",
    )
    parser.add_argument(
        "-u", "--unit", choices=UNITS, default="paragraphs",
        help="what to count (default: paragraphs)",
    )
    parser.add_argument(
        "-f", "--format", choices=FORMATS, default="text",
        help="output format (default: text)",
    )
    parser.add_argument(
        "-s", "--seed", type=int,
        help="seed for reproducible output (default: random)",
    )
    parser.add_argument(
        "--no-classic", action="store_true",
        help='do not start with "Lorem ipsum dolor sit amet..."',
    )
    parser.add_argument(
        "-c", "--copy", action="store_true",
        help="also copy the result to the clipboard",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    seed = random_seed() if args.seed is None else args.seed
    try:
        blocks = generate(args.count, args.unit, seed=seed, classic=not args.no_classic)
    except ValueError as exc:
        parser.error(str(exc))

    text = render(blocks, args.format)
    print(text)
    if args.copy:
        try:
            copy(text)
        except ClipboardError as exc:
            print(f"lorem-ipsum: {exc}", file=sys.stderr)
            return 1
        print(f"Copied to clipboard (seed {seed}).", file=sys.stderr)
    return 0
