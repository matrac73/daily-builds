"""Mini-batch training with the Adam optimizer."""

import math

from .gru import GRU


class Adam:
    def __init__(self, params, learning_rate, beta1=0.9, beta2=0.999, epsilon=1e-8):
        self.params = params
        self.learning_rate = learning_rate
        self.beta1 = beta1
        self.beta2 = beta2
        self.epsilon = epsilon
        self.steps = 0
        self.m = {name: [[0.0] * len(row) for row in mat] for name, mat in params.items()}
        self.v = {name: [[0.0] * len(row) for row in mat] for name, mat in params.items()}

    def update(self, grads, scale=1.0):
        """Apply one step using ``grads * scale``."""
        self.steps += 1
        b1, b2, eps = self.beta1, self.beta2, self.epsilon
        rate = (
            self.learning_rate
            * math.sqrt(1.0 - b2 ** self.steps)
            / (1.0 - b1 ** self.steps)
        )
        for name, matrix in self.params.items():
            for row, g_row, m_row, v_row in zip(matrix, grads[name], self.m[name], self.v[name]):
                for j, g in enumerate(g_row):
                    g *= scale
                    m = m_row[j] = b1 * m_row[j] + (1.0 - b1) * g
                    v = v_row[j] = b2 * v_row[j] + (1.0 - b2) * g * g
                    row[j] -= rate * m / (math.sqrt(v) + eps)


def mean_loss(model, sequences):
    return sum(model.loss(tokens) for tokens in sequences) / len(sequences)


def train(names, vocab, rng, hidden_size=32, epochs=30, batch_size=8,
          learning_rate=0.01, validation_fraction=0.1, patience=3, on_epoch=None):
    """Train a GRU on ``names``; return ``(model, history)``.

    A slice of the names is held out to measure how well the model generalises.
    Training stops early once the validation loss has not improved for
    ``patience`` epochs, and the returned model holds the weights of the best
    epoch, the last entry of ``history``. Without a validation set, all
    ``epochs`` are run.

    ``history`` has one ``{"epoch", "train_loss", "validation_loss"}`` dict per
    kept epoch; ``on_epoch`` receives every epoch as training progresses.
    """
    sequences = [vocab.encode(name) for name in names]
    rng.shuffle(sequences)
    held_out = int(len(sequences) * validation_fraction)
    validation, training = sequences[:held_out], sequences[held_out:]
    if not training:
        raise ValueError("no names to train on")

    model = GRU.random(len(vocab), hidden_size, rng)
    optimizer = Adam(model.params, learning_rate)
    history = []
    best_params = None
    best_epoch = 0
    for epoch in range(1, epochs + 1):
        rng.shuffle(training)
        epoch_loss = 0.0
        for start in range(0, len(training), batch_size):
            batch = training[start:start + batch_size]
            grads = model.zero_grads()
            for tokens in batch:
                epoch_loss += model.accumulate_gradients(tokens, grads)
            optimizer.update(grads, scale=1.0 / len(batch))
        entry = {
            "epoch": epoch,
            "train_loss": epoch_loss / len(training),
            "validation_loss": mean_loss(model, validation) if validation else None,
        }
        history.append(entry)
        if on_epoch:
            on_epoch(entry)
        if not validation:
            continue
        if not best_epoch or entry["validation_loss"] < history[best_epoch - 1]["validation_loss"]:
            best_epoch = epoch
            best_params = {name: [row[:] for row in mat] for name, mat in model.params.items()}
        elif epoch - best_epoch >= patience:
            break
    if best_params is not None:
        model.params = best_params
        history = history[:best_epoch]
    return model, history
