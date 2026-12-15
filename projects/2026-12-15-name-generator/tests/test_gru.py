import math
import random

import pytest

from namegen.data import Vocabulary
from namegen.gru import GRU, load_model, save_model, softmax


@pytest.fixture
def model():
    return GRU.random(vocab_size=5, hidden_size=4, rng=random.Random(1))


def test_softmax_sums_to_one_and_keeps_order():
    probs = softmax([1.0, 3.0, 2.0])
    assert sum(probs) == pytest.approx(1.0)
    assert probs[1] > probs[2] > probs[0]


def test_softmax_low_temperature_sharpens_distribution():
    assert softmax([1.0, 2.0], temperature=0.1)[1] > softmax([1.0, 2.0])[1]


def test_softmax_survives_large_logits():
    assert softmax([1000.0, 0.0])[0] == pytest.approx(1.0)


def test_step_keeps_hidden_state_bounded(model):
    h = model.initial_state()
    for token in [0, 3, 1, 4, 2]:
        h, _ = model.step(token, h)
    assert len(h) == 4
    assert all(-1.0 < value < 1.0 for value in h)


def test_untrained_loss_is_close_to_uniform(model):
    assert model.loss([0, 1, 2, 3, 0]) == pytest.approx(math.log(5), abs=0.5)


def test_accumulate_gradients_returns_the_loss(model):
    tokens = [0, 2, 4, 1, 0]
    assert model.accumulate_gradients(tokens, model.zero_grads()) == pytest.approx(
        model.loss(tokens)
    )


def test_analytic_gradients_match_finite_differences(model):
    tokens = [0, 2, 4, 4, 1, 3, 0]
    grads = model.zero_grads()
    model.accumulate_gradients(tokens, grads)

    eps = 1e-5
    for name, matrix in model.params.items():
        for i, row in enumerate(matrix):
            for j, original in enumerate(row):
                row[j] = original + eps
                up = model.loss(tokens)
                row[j] = original - eps
                down = model.loss(tokens)
                row[j] = original
                numeric = (up - down) / (2 * eps)
                assert grads[name][i][j] == pytest.approx(numeric, abs=1e-7), (name, i, j)


def test_gradients_accumulate_across_sequences(model):
    tokens = [0, 1, 2, 0]
    once = model.zero_grads()
    model.accumulate_gradients(tokens, once)
    twice = model.zero_grads()
    model.accumulate_gradients(tokens, twice)
    model.accumulate_gradients(tokens, twice)
    assert twice["Un"][1][2] == pytest.approx(2 * once["Un"][1][2])


def test_save_and_load_round_trip(tmp_path, model):
    vocab = Vocabulary("abcd")
    path = tmp_path / "model.json"
    save_model(path, model, vocab, {"names": 3})

    loaded, loaded_vocab, meta = load_model(path)

    assert loaded_vocab.chars == vocab.chars
    assert meta == {"names": 3}
    assert loaded.loss([0, 1, 2, 0]) == pytest.approx(model.loss([0, 1, 2, 0]), abs=1e-3)


def test_from_dict_rejects_wrong_shapes(model):
    payload = model.to_dict()
    payload["params"]["Uz"].pop()
    with pytest.raises(ValueError, match="Uz"):
        GRU.from_dict(payload)
