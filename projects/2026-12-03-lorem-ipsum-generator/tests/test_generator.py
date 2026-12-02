import re

import pytest

from lorem_ipsum import MAX_COUNT, generate, render
from lorem_ipsum.generator import CLASSIC_SENTENCE, WORDS, Mulberry32

SENTENCE_END = re.compile(r"(?<=\.) ")


def words_of(text):
    return re.findall(r"[a-z]+", text.lower())


def test_mulberry32_matches_reference_values():
    # Reference output of the canonical JavaScript mulberry32 with seed 42.
    rng = Mulberry32(42)
    assert [rng.next_u32() for _ in range(3)] == [2581720956, 1925393290, 3661312704]


def test_randint_stays_within_bounds():
    rng = Mulberry32(7)
    draws = {rng.randint(3, 6) for _ in range(500)}
    assert draws == {3, 4, 5, 6}


@pytest.mark.parametrize("count", [1, 2, 5, 40])
def test_paragraph_count(count):
    assert len(generate(count, seed=1)) == count


def test_paragraphs_have_four_to_eight_sentences():
    for paragraph in generate(50, seed=3):
        assert 4 <= len(SENTENCE_END.split(paragraph)) <= 8


def test_sentences_are_capitalised_and_end_with_a_period():
    for paragraph in generate(20, seed=5, classic=False):
        for sentence in SENTENCE_END.split(paragraph):
            assert sentence[0].isupper()
            assert sentence.endswith(".")
            assert ",." not in sentence and " ," not in sentence


def test_only_known_words_are_used():
    text = render(generate(30, seed=11))
    assert set(words_of(text)) <= set(WORDS)


def test_no_word_is_repeated_back_to_back():
    for paragraph in generate(60, seed=13, classic=False):
        for sentence in SENTENCE_END.split(paragraph):
            words = words_of(sentence)
            assert all(a != b for a, b in zip(words, words[1:]))


def test_classic_opening_only_on_first_paragraph():
    blocks = generate(3, seed=2)
    assert blocks[0].startswith(CLASSIC_SENTENCE)
    assert not blocks[1].startswith("Lorem ipsum")


def test_classic_opening_can_be_disabled():
    for seed in range(20):
        assert not generate(1, seed=seed, classic=False)[0].startswith(CLASSIC_SENTENCE)


@pytest.mark.parametrize("count", [1, 2, 9])
@pytest.mark.parametrize("classic", [True, False])
def test_sentence_unit_returns_exact_sentence_count(count, classic):
    blocks = generate(count, "sentences", seed=4, classic=classic)
    assert len(blocks) == 1
    assert len(SENTENCE_END.split(blocks[0])) == count


@pytest.mark.parametrize("count", [1, 3, 8, 9, 250])
@pytest.mark.parametrize("classic", [True, False])
def test_word_unit_returns_exact_word_count(count, classic):
    blocks = generate(count, "words", seed=6, classic=classic)
    assert len(blocks) == 1
    assert len(blocks[0].split()) == count
    assert blocks[0][0].isupper() and blocks[0].endswith(".")


def test_word_unit_classic_prefix_is_truncated_to_count():
    assert generate(3, "words", seed=0) == ["Lorem ipsum dolor."]


def test_same_seed_gives_same_text():
    assert generate(4, seed=123) == generate(4, seed=123)


def test_different_seeds_give_different_text():
    assert generate(4, seed=1) != generate(4, seed=2)


def test_unseeded_calls_differ():
    assert generate(3) != generate(3)


@pytest.mark.parametrize("count", [0, -1, MAX_COUNT + 1, 2.5, "3", True, None])
def test_invalid_count_is_rejected(count):
    with pytest.raises(ValueError, match="count"):
        generate(count)


def test_max_count_is_accepted():
    assert len(generate(MAX_COUNT, seed=1)) == MAX_COUNT


def test_invalid_unit_is_rejected():
    with pytest.raises(ValueError, match="unit"):
        generate(2, "chapters")


def test_render_text_separates_paragraphs_with_blank_lines():
    assert render(["A.", "B."]) == "A.\n\nB."


def test_render_html_wraps_paragraphs():
    assert render(["A.", "B."], "html") == "<p>A.</p>\n<p>B.</p>"


def test_render_rejects_unknown_format():
    with pytest.raises(ValueError, match="format"):
        render(["A."], "pdf")
