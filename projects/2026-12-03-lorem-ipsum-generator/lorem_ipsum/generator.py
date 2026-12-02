"""Deterministic lorem ipsum generation.

The algorithm only uses 32-bit integer arithmetic so that the JavaScript port
(``lorem.js``, used by the web UI) produces byte-identical output for a seed.
"""

from __future__ import annotations

import secrets

_MASK = 0xFFFFFFFF

MAX_COUNT = 1000
UNITS = ("paragraphs", "sentences", "words")
FORMATS = ("text", "html")

CLASSIC_WORDS = (
    "lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit",
)
CLASSIC_SENTENCE = "Lorem ipsum dolor sit amet, consectetur adipiscing elit."

WORDS = (
    "lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit",
    "sed", "do", "eiusmod", "tempor", "incididunt", "ut", "labore", "et",
    "dolore", "magna", "aliqua", "enim", "ad", "minim", "veniam", "quis",
    "nostrud", "exercitation", "ullamco", "laboris", "nisi", "aliquip", "ex", "ea",
    "commodo", "consequat", "duis", "aute", "irure", "in", "reprehenderit", "voluptate",
    "velit", "esse", "cillum", "eu", "fugiat", "nulla", "pariatur", "excepteur",
    "sint", "occaecat", "cupidatat", "non", "proident", "sunt", "culpa", "qui",
    "officia", "deserunt", "mollit", "anim", "id", "est", "laborum", "perspiciatis",
    "unde", "omnis", "iste", "natus", "error", "voluptatem", "accusantium", "doloremque",
    "laudantium", "totam", "rem", "aperiam", "eaque", "ipsa", "quae", "ab",
    "illo", "inventore", "veritatis", "quasi", "architecto", "beatae", "vitae", "dicta",
    "explicabo", "nemo", "ipsam", "quia", "voluptas", "aspernatur", "aut", "odit",
    "fugit", "consequuntur", "magni", "dolores", "eos", "ratione", "sequi", "nesciunt",
    "neque", "porro", "quisquam", "dolorem", "adipisci", "numquam", "eius", "modi",
    "tempora", "incidunt", "magnam", "aliquam", "quaerat", "minima", "nostrum", "ullam",
    "corporis", "suscipit", "laboriosam", "harum", "quidem", "rerum", "facilis", "expedita",
    "distinctio", "nam", "libero", "tempore", "cum", "soluta", "nobis", "eligendi",
    "optio", "cumque", "nihil", "impedit", "quo", "minus", "maxime", "placeat",
    "facere", "possimus", "assumenda", "repellendus", "temporibus", "autem", "quibusdam", "officiis",
    "debitis", "necessitatibus", "saepe", "eveniet", "voluptates", "repudiandae", "recusandae", "itaque",
    "earum", "hic", "tenetur", "sapiente", "delectus", "reiciendis", "voluptatibus", "maiores",
    "alias", "perferendis", "doloribus", "asperiores", "repellat",
)


class Mulberry32:
    """Tiny 32-bit PRNG (mulberry32), easy to port bit-for-bit to JavaScript."""

    def __init__(self, seed: int) -> None:
        self._state = seed & _MASK

    def next_u32(self) -> int:
        self._state = (self._state + 0x6D2B79F5) & _MASK
        t = self._state
        t = ((t ^ (t >> 15)) * (t | 1)) & _MASK
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
        return t ^ (t >> 14)

    def randint(self, low: int, high: int) -> int:
        """Return an integer in the inclusive range [low, high]."""
        return low + self.next_u32() % (high - low + 1)


def random_seed() -> int:
    return secrets.randbits(32)


def _capitalize(text: str) -> str:
    return text[0].upper() + text[1:]


def _pick_words(rng: Mulberry32, count: int, previous: str = "") -> list[str]:
    """Draw ``count`` words, never repeating the same word twice in a row."""
    words = []
    for _ in range(count):
        word = WORDS[rng.randint(0, len(WORDS) - 1)]
        while word == previous:
            word = WORDS[rng.randint(0, len(WORDS) - 1)]
        words.append(word)
        previous = word
    return words


def _sentence(rng: Mulberry32) -> str:
    words = _pick_words(rng, rng.randint(6, 16))
    for i in range(2, len(words) - 1):
        if rng.randint(0, 7) == 0:
            words[i] += ","
    return _capitalize(" ".join(words)) + "."


def _paragraph(rng: Mulberry32, sentence_count: int, classic: bool) -> str:
    sentences = [CLASSIC_SENTENCE] if classic else []
    while len(sentences) < sentence_count:
        sentences.append(_sentence(rng))
    return " ".join(sentences)


def _word_run(rng: Mulberry32, count: int, classic: bool) -> str:
    words = list(CLASSIC_WORDS[:count]) if classic else []
    words += _pick_words(rng, count - len(words), words[-1] if words else "")
    return _capitalize(" ".join(words)) + "."


def generate(
    count: int = 5,
    unit: str = "paragraphs",
    *,
    seed: int | None = None,
    classic: bool = True,
) -> list[str]:
    """Generate lorem ipsum as a list of text blocks (paragraphs).

    ``count`` is a number of paragraphs, sentences or words depending on
    ``unit``; sentences and words are returned as a single block. With
    ``classic`` the text opens with the traditional "Lorem ipsum dolor sit
    amet…". The same ``seed`` always yields the same text.
    """
    if unit not in UNITS:
        raise ValueError(f"unit must be one of {', '.join(UNITS)}")
    if isinstance(count, bool) or not isinstance(count, int) or not 1 <= count <= MAX_COUNT:
        raise ValueError(f"count must be an integer between 1 and {MAX_COUNT}")

    rng = Mulberry32(random_seed() if seed is None else seed)
    if unit == "words":
        return [_word_run(rng, count, classic)]
    if unit == "sentences":
        return [_paragraph(rng, count, classic)]
    return [_paragraph(rng, rng.randint(4, 8), classic and i == 0) for i in range(count)]


def render(blocks: list[str], fmt: str = "text") -> str:
    """Join blocks as plain text (blank-line separated) or HTML ``<p>`` tags."""
    if fmt not in FORMATS:
        raise ValueError(f"format must be one of {', '.join(FORMATS)}")
    if fmt == "html":
        return "\n".join(f"<p>{block}</p>" for block in blocks)
    return "\n\n".join(blocks)
