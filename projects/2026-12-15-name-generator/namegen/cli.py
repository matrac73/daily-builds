"""Command-line interface: ``python -m namegen {generate,train}``."""

import argparse
import random
import sys
from pathlib import Path

from .data import Vocabulary, load_names
from .gru import load_model, save_model
from .sampling import MAX_LENGTH, generate_names
from .training import train

ROOT = Path(__file__).resolve().parent.parent


def build_parser():
    parser = argparse.ArgumentParser(
        prog="namegen", description="Generate names with a character-level GRU."
    )
    commands = parser.add_subparsers(dest="command", required=True)

    gen = commands.add_parser("generate", help="generate names from a trained model")
    gen.add_argument("prefix", nargs="?", default="",
                     help="first letters of the name (typically 2 or 3)")
    gen.add_argument("-d", "--dataset", default="people",
                     help="bundled model to use: people or dinosaurs (default: people)")
    gen.add_argument("-m", "--model", type=Path,
                     help="path to a model file (overrides --dataset)")
    gen.add_argument("-n", "--count", type=int, default=10,
                     help="how many names to generate (default: 10)")
    gen.add_argument("-t", "--temperature", type=float, default=0.8,
                     help="creativity: low is safe, high is wild (default: 0.8)")
    gen.add_argument("--max-length", type=int, default=MAX_LENGTH,
                     help=f"longest name allowed (default: {MAX_LENGTH})")
    gen.add_argument("--allow-known", action="store_true",
                     help="keep names that appear in the training data")
    gen.add_argument("--seed", type=int, help="random seed for reproducible output")

    tr = commands.add_parser("train", help="train a model on a list of names")
    tr.add_argument("names", type=Path, help="text file with one name per line")
    tr.add_argument("-o", "--output", type=Path, required=True, help="model file to write")
    tr.add_argument("--hidden", type=int, default=32, help="hidden state size (default: 32)")
    tr.add_argument("--epochs", type=int, default=30, help="passes over the data (default: 30)")
    tr.add_argument("--batch-size", type=int, default=8, help="names per update (default: 8)")
    tr.add_argument("--learning-rate", type=float, default=0.01,
                    help="Adam learning rate (default: 0.01)")
    tr.add_argument("--patience", type=int, default=3,
                    help="stop after this many epochs without validation progress (default: 3)")
    tr.add_argument("--seed", type=int, default=0, help="random seed (default: 0)")
    return parser


def run_generate(args):
    model_path = args.model or ROOT / "models" / f"{args.dataset}.json"
    if not model_path.is_file():
        raise ValueError(f"model file not found: {model_path}")
    model, vocab, meta = load_model(model_path)

    known = ()
    data_path = ROOT / "data" / meta.get("names_file", "")
    if not args.allow_known and data_path.is_file():
        known = load_names(data_path)

    names = generate_names(
        model, vocab, random.Random(args.seed), args.count, exclude=known,
        prefix=args.prefix, temperature=args.temperature, max_length=args.max_length,
    )
    for name in names:
        print(name)
    if len(names) < args.count:
        print(f"Only found {len(names)} distinct name(s); try a higher --temperature.",
              file=sys.stderr)


def run_train(args):
    names = load_names(args.names)
    vocab = Vocabulary.from_names(names)
    print(f"Training on {len(names)} names, {len(vocab)} tokens, hidden size {args.hidden}")

    def report(entry):
        validation = entry["validation_loss"]
        suffix = "" if validation is None else f"  validation {validation:.4f}"
        print(f"epoch {entry['epoch']:3d}  train {entry['train_loss']:.4f}{suffix}", flush=True)

    model, history = train(
        names, vocab, random.Random(args.seed), hidden_size=args.hidden,
        epochs=args.epochs, batch_size=args.batch_size,
        learning_rate=args.learning_rate, patience=args.patience, on_epoch=report,
    )
    meta = {"names_file": args.names.name, "names": len(names), **history[-1]}
    save_model(args.output, model, vocab, meta)
    print(f"Saved {args.output} (weights from epoch {meta['epoch']})")


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        if args.command == "generate":
            run_generate(args)
        else:
            run_train(args)
    except (ValueError, OSError) as err:
        print(f"error: {err}", file=sys.stderr)
        return 1
    return 0
