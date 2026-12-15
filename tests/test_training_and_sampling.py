import random

import pytest

from namegen.data import Vocabulary
from namegen.gru import GRU
from namegen.sampling import generate_name, generate_names
from namegen.training import mean_loss, train

NAMES = ["anna", "hanna", "nana", "ana", "hana", "nan", "ann", "hannah"]


@pytest.fixture(scope="module")
def trained():
    vocab = Vocabulary.from_names(NAMES)
    model, history = train(
        NAMES, vocab, random.Random(0), hidden_size=8, epochs=40,
        batch_size=4, learning_rate=0.02, validation_fraction=0.0,
    )
    return model, vocab, history


def test_training_reduces_the_loss(trained):
    _, _, history = trained
    assert len(history) == 40
    assert history[-1]["train_loss"] < history[0]["train_loss"] * 0.7
    assert history[-1]["validation_loss"] is None


def test_training_reports_validation_loss_and_progress():
    vocab = Vocabulary.from_names(NAMES)
    seen = []
    _, history = train(
        NAMES, vocab, random.Random(0), hidden_size=4, epochs=2,
        validation_fraction=0.25, on_epoch=seen.append,
    )
    assert len(seen) == 2
    assert history == seen[:len(history)]
    assert all(entry["validation_loss"] > 0 for entry in history)


def test_early_stopping_keeps_the_best_epoch():
    vocab = Vocabulary.from_names(NAMES)
    seen = []
    model, history = train(
        NAMES, vocab, random.Random(0), hidden_size=8, epochs=200, batch_size=2,
        learning_rate=0.05, validation_fraction=0.25, patience=2, on_epoch=seen.append,
    )
    losses = [entry["validation_loss"] for entry in seen]
    assert len(seen) < 200
    assert history[-1]["validation_loss"] == min(losses)
    assert len(seen) == len(history) + 2

    held_out = [vocab.encode(name) for name in NAMES]
    random.Random(0).shuffle(held_out)
    assert mean_loss(model, held_out[:2]) == pytest.approx(min(losses))


def test_training_needs_names():
    with pytest.raises(ValueError):
        train([], Vocabulary("a"), random.Random(0))


def test_generated_names_use_learned_letters_and_capitalisation(trained):
    model, vocab, _ = trained
    rng = random.Random(3)
    for _ in range(20):
        name = generate_name(model, vocab, rng)
        assert name == name.capitalize()
        assert set(name.lower()) <= set(vocab.chars)
        assert 3 <= len(name) <= 20


def test_prefix_is_kept(trained):
    model, vocab, _ = trained
    rng = random.Random(5)
    for prefix in ("ha", "nan", " AN "):
        name = generate_name(model, vocab, rng, prefix=prefix)
        assert name.lower().startswith(prefix.strip().lower())


def test_length_limits_are_respected(trained):
    model, vocab, _ = trained
    rng = random.Random(7)
    for _ in range(20):
        name = generate_name(model, vocab, rng, temperature=2.0, min_length=5, max_length=6)
        assert 5 <= len(name) <= 6


def test_same_seed_gives_same_name(trained):
    model, vocab, _ = trained
    first = generate_name(model, vocab, random.Random(11), prefix="ha")
    second = generate_name(model, vocab, random.Random(11), prefix="ha")
    assert first == second


def test_invalid_sampling_arguments_are_rejected(trained):
    model, vocab, _ = trained
    rng = random.Random(0)
    with pytest.raises(ValueError, match="temperature"):
        generate_name(model, vocab, rng, temperature=0)
    with pytest.raises(ValueError, match="vocabulary"):
        generate_name(model, vocab, rng, prefix="xy")
    with pytest.raises(ValueError, match="shorter"):
        generate_name(model, vocab, rng, prefix="anna", max_length=4)


def test_generate_names_returns_distinct_new_names(trained):
    model, vocab, _ = trained
    names = generate_names(model, vocab, random.Random(2), 5, exclude=NAMES, temperature=1.2)
    assert len(names) == len(set(names)) == 5
    assert not {name.lower() for name in names} & set(NAMES)


def test_generate_names_gives_up_when_nothing_new_is_possible():
    vocab = Vocabulary("a")
    model = GRU.random(len(vocab), 2, random.Random(0))
    names = generate_names(model, vocab, random.Random(0), 5, min_length=2, max_length=2)
    assert names == ["Aa"]
