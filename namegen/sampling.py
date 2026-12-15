"""Sampling names from a trained model."""

from .data import BOUNDARY
from .gru import softmax

MIN_LENGTH = 3
MAX_LENGTH = 16


def generate_name(model, vocab, rng, prefix="", temperature=0.8,
                  min_length=MIN_LENGTH, max_length=MAX_LENGTH):
    """Sample one name that starts with ``prefix``.

    The prefix is fed through the network first so the following letters are
    conditioned on it. Lower temperatures give safer, more typical names;
    higher temperatures give more surprising ones.
    """
    if temperature <= 0:
        raise ValueError("temperature must be positive")
    prefix = prefix.strip().lower()
    if len(prefix) >= max_length:
        raise ValueError(f"prefix must be shorter than {max_length} characters")

    ids = vocab.char_ids(prefix)
    h = model.initial_state()
    for token in [BOUNDARY, *ids]:
        h, _ = model.step(token, h)

    while len(ids) < max_length:
        weights = softmax(model.logits(h), temperature)
        if len(ids) < min_length:
            weights[BOUNDARY] = 0.0
        token = rng.choices(range(model.vocab_size), weights=weights)[0]
        if token == BOUNDARY:
            break
        ids.append(token)
        h, _ = model.step(token, h)
    return vocab.decode(ids).capitalize()


def generate_names(model, vocab, rng, count, exclude=(), max_attempts_per_name=20, **options):
    """Sample up to ``count`` distinct names, skipping those in ``exclude``.

    ``exclude`` holds lowercase names to reject, typically the training set so
    that every result is a new invention. Fewer than ``count`` names are
    returned if the model keeps repeating itself.
    """
    rejected = set(exclude)
    names = []
    for _ in range(count * max_attempts_per_name):
        if len(names) == count:
            break
        name = generate_name(model, vocab, rng, **options)
        if name.lower() not in rejected:
            rejected.add(name.lower())
            names.append(name)
    return names
