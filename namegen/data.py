"""Dataset loading and the character vocabulary."""

from pathlib import Path

BOUNDARY = 0
"""Token id marking both the start and the end of a name."""


def load_names(path):
    """Read one name per line, lowercased, without blanks or duplicates."""
    names = []
    seen = set()
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        name = line.strip().lower()
        if name and name not in seen:
            seen.add(name)
            names.append(name)
    return names


class Vocabulary:
    """Maps characters to token ids; id 0 is reserved for the name boundary."""

    def __init__(self, chars):
        self.chars = list(chars)
        if len(set(self.chars)) != len(self.chars):
            raise ValueError("vocabulary characters must be unique")
        self._ids = {ch: i + 1 for i, ch in enumerate(self.chars)}

    @classmethod
    def from_names(cls, names):
        return cls(sorted(set("".join(names))))

    def __len__(self):
        return len(self.chars) + 1

    def __contains__(self, ch):
        return ch in self._ids

    def char_ids(self, text):
        """Token ids of ``text``, without boundary tokens."""
        try:
            return [self._ids[ch] for ch in text]
        except KeyError as err:
            raise ValueError(f"character {err.args[0]!r} is not in the vocabulary") from None

    def encode(self, name):
        """Token ids of a full name, wrapped in boundary tokens."""
        return [BOUNDARY, *self.char_ids(name), BOUNDARY]

    def decode(self, ids):
        return "".join(self.chars[i - 1] for i in ids if i != BOUNDARY)
