"""Lorem ipsum generator: seedable placeholder text for the CLI and the web."""

from .generator import FORMATS, MAX_COUNT, UNITS, generate, random_seed, render

__all__ = ["FORMATS", "MAX_COUNT", "UNITS", "generate", "random_seed", "render"]
__version__ = "1.0.0"
