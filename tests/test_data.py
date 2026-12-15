import pytest

from namegen.data import BOUNDARY, Vocabulary, load_names


def test_load_names_normalises_and_deduplicates(tmp_path):
    path = tmp_path / "names.txt"
    path.write_text("Anna\n\n  bob \nANNA\ncarl\n", encoding="utf-8")
    assert load_names(path) == ["anna", "bob", "carl"]


def test_vocabulary_reserves_id_zero_for_the_boundary():
    vocab = Vocabulary.from_names(["cab", "abba"])
    assert vocab.chars == ["a", "b", "c"]
    assert len(vocab) == 4
    assert vocab.encode("cab") == [BOUNDARY, 3, 1, 2, BOUNDARY]


def test_decode_reverses_encode():
    vocab = Vocabulary.from_names(["zoe", "liam"])
    assert vocab.decode(vocab.encode("zoe")) == "zoe"


def test_unknown_character_is_rejected():
    vocab = Vocabulary("abc")
    assert "a" in vocab and "z" not in vocab
    with pytest.raises(ValueError, match="'z'"):
        vocab.char_ids("abz")


def test_duplicate_characters_are_rejected():
    with pytest.raises(ValueError):
        Vocabulary("aab")
