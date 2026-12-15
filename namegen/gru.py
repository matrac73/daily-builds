"""A single-layer GRU language model with hand-written backpropagation.

Every parameter is a matrix stored as a list of rows:

* ``Wz``, ``Wr``, ``Wn`` (vocab x hidden): input weights. Inputs are one-hot,
  so multiplying by them is just picking the row of the current token.
* ``Uz``, ``Ur``, ``Un`` (hidden x hidden): recurrent weights.
* ``bz``, ``br``, ``bn`` (1 x hidden): gate biases.
* ``V`` (vocab x hidden) and ``c`` (1 x vocab): output projection.

One step computes::

    z  = sigmoid(Wz[x] + Uz.h + bz)        update gate
    r  = sigmoid(Wr[x] + Ur.h + br)        reset gate
    n  = tanh(Wn[x] + r * (Un.h) + bn)     candidate state
    h' = (1 - z) * n + z * h
    logits = V.h' + c
"""

import json
import math
from pathlib import Path

from .data import Vocabulary

PARAM_NAMES = ("Wz", "Wr", "Wn", "Uz", "Ur", "Un", "bz", "br", "bn", "V", "c")


def _sigmoid(x):
    if x >= 0:
        return 1.0 / (1.0 + math.exp(-x))
    e = math.exp(x)
    return e / (1.0 + e)


def _matvec(matrix, vec):
    return [sum(a * b for a, b in zip(row, vec)) for row in matrix]


def _add_transposed_matvec(out, matrix, vec):
    """Return ``out + matrix^T . vec``."""
    for coeff, row in zip(vec, matrix):
        if coeff:
            out = [o + coeff * a for o, a in zip(out, row)]
    return out


def _add_outer(grad, left, right):
    """Accumulate the outer product ``left x right`` into ``grad`` in place."""
    for i, coeff in enumerate(left):
        if coeff:
            grad[i] = [g + coeff * b for g, b in zip(grad[i], right)]


def _add_to_row(grad, index, vec):
    grad[index] = [g + v for g, v in zip(grad[index], vec)]


def softmax(logits, temperature=1.0):
    scaled = [value / temperature for value in logits]
    peak = max(scaled)
    exps = [math.exp(value - peak) for value in scaled]
    total = sum(exps)
    return [e / total for e in exps]


class GRU:
    def __init__(self, vocab_size, hidden_size, params):
        self.vocab_size = vocab_size
        self.hidden_size = hidden_size
        self.params = params

    @classmethod
    def random(cls, vocab_size, hidden_size, rng):
        """Create a model with small uniform random weights and zero biases."""
        scale = 1.0 / math.sqrt(hidden_size)
        shapes = cls._shapes(vocab_size, hidden_size)
        params = {}
        for name, (rows, cols) in shapes.items():
            is_bias = rows == 1
            params[name] = [
                [0.0 if is_bias else rng.uniform(-scale, scale) for _ in range(cols)]
                for _ in range(rows)
            ]
        return cls(vocab_size, hidden_size, params)

    @staticmethod
    def _shapes(vocab_size, hidden_size):
        shapes = {}
        for gate in "zrn":
            shapes["W" + gate] = (vocab_size, hidden_size)
            shapes["U" + gate] = (hidden_size, hidden_size)
            shapes["b" + gate] = (1, hidden_size)
        shapes["V"] = (vocab_size, hidden_size)
        shapes["c"] = (1, vocab_size)
        return shapes

    def zero_grads(self):
        return {
            name: [[0.0] * len(row) for row in matrix]
            for name, matrix in self.params.items()
        }

    def initial_state(self):
        return [0.0] * self.hidden_size

    def step(self, token, h):
        """Advance the hidden state by one token; return ``(h_new, cache)``."""
        p = self.params
        z = [
            _sigmoid(w + u + b)
            for w, u, b in zip(p["Wz"][token], _matvec(p["Uz"], h), p["bz"][0])
        ]
        r = [
            _sigmoid(w + u + b)
            for w, u, b in zip(p["Wr"][token], _matvec(p["Ur"], h), p["br"][0])
        ]
        q = _matvec(p["Un"], h)
        n = [
            math.tanh(w + ri * qi + b)
            for w, ri, qi, b in zip(p["Wn"][token], r, q, p["bn"][0])
        ]
        h_new = [(1.0 - zi) * ni + zi * hi for zi, ni, hi in zip(z, n, h)]
        return h_new, (token, h, z, r, q, n)

    def logits(self, h):
        return [o + b for o, b in zip(_matvec(self.params["V"], h), self.params["c"][0])]

    def loss(self, tokens):
        """Mean cross-entropy (in nats) of predicting each next token."""
        h = self.initial_state()
        total = 0.0
        for token, target in zip(tokens, tokens[1:]):
            h, _ = self.step(token, h)
            total -= math.log(softmax(self.logits(h))[target])
        return total / (len(tokens) - 1)

    def accumulate_gradients(self, tokens, grads):
        """Backpropagate through one sequence, adding into ``grads``.

        Returns the mean cross-entropy loss of the sequence.
        """
        p = self.params
        steps = len(tokens) - 1
        h = self.initial_state()
        caches = []
        output_deltas = []
        total = 0.0
        for token, target in zip(tokens, tokens[1:]):
            h, cache = self.step(token, h)
            probs = softmax(self.logits(h))
            total -= math.log(probs[target])
            delta = [prob / steps for prob in probs]
            delta[target] -= 1.0 / steps
            caches.append((cache, h))
            output_deltas.append(delta)

        dh_next = [0.0] * self.hidden_size
        for (cache, h_new), dlogits in zip(reversed(caches), reversed(output_deltas)):
            token, h_prev, z, r, q, n = cache
            _add_outer(grads["V"], dlogits, h_new)
            _add_to_row(grads["c"], 0, dlogits)
            dh = _add_transposed_matvec(dh_next, p["V"], dlogits)

            dan = [d * (1.0 - zi) * (1.0 - ni * ni) for d, zi, ni in zip(dh, z, n)]
            daz = [
                d * (hi - ni) * zi * (1.0 - zi)
                for d, hi, ni, zi in zip(dh, h_prev, n, z)
            ]
            dar = [d * qi * ri * (1.0 - ri) for d, qi, ri in zip(dan, q, r)]
            dq = [d * ri for d, ri in zip(dan, r)]

            dh_next = [d * zi for d, zi in zip(dh, z)]
            for gate, d_act, d_rec in (("z", daz, daz), ("r", dar, dar), ("n", dan, dq)):
                _add_to_row(grads["W" + gate], token, d_act)
                _add_to_row(grads["b" + gate], 0, d_act)
                _add_outer(grads["U" + gate], d_rec, h_prev)
                dh_next = _add_transposed_matvec(dh_next, p["U" + gate], d_rec)
        return total / steps

    def to_dict(self, digits=5):
        return {
            "hidden_size": self.hidden_size,
            "vocab_size": self.vocab_size,
            "params": {
                name: [[round(value, digits) for value in row] for row in self.params[name]]
                for name in PARAM_NAMES
            },
        }

    @classmethod
    def from_dict(cls, payload):
        vocab_size = payload["vocab_size"]
        hidden_size = payload["hidden_size"]
        params = payload["params"]
        for name, (rows, cols) in cls._shapes(vocab_size, hidden_size).items():
            matrix = params.get(name)
            if matrix is None or len(matrix) != rows or any(len(row) != cols for row in matrix):
                raise ValueError(f"parameter {name!r} is missing or has the wrong shape")
        return cls(vocab_size, hidden_size, {name: params[name] for name in PARAM_NAMES})


def save_model(path, model, vocab, meta=None):
    payload = {"chars": vocab.chars, "meta": meta or {}, **model.to_dict()}
    Path(path).write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")


def load_model(path):
    """Load a saved model; return ``(model, vocab, meta)``."""
    payload = json.loads(Path(path).read_text(encoding="utf-8"))
    vocab = Vocabulary(payload["chars"])
    model = GRU.from_dict(payload)
    if model.vocab_size != len(vocab):
        raise ValueError("model vocabulary size does not match its character list")
    return model, vocab, payload.get("meta", {})
