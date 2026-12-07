from datetime import datetime, timedelta

import pytest

from shuffledeck.bench import BenchResult, RoundsError, analyse, parse_rounds, run_benchmark
from shuffledeck.rng import ALGORITHMS, ALGORITHMS_BY_KEY


@pytest.mark.parametrize("text, expected", [("1", 1), (" 500 ", 500), ("10000", 10_000)])
def test_parse_rounds_accepts_valid_input(text, expected):
    assert parse_rounds(text) == expected


@pytest.mark.parametrize(
    "text, fragment",
    [
        (None, "enter the number"),
        ("", "enter the number"),
        ("   ", "enter the number"),
        ("abc", "not a valid integer"),
        ("12.5", "not a valid integer"),
        ("1e3", "not a valid integer"),
        ("0", "between"),
        ("-4", "between"),
        ("10001", "between"),
    ],
)
def test_parse_rounds_rejects_invalid_input(text, fragment):
    with pytest.raises(RoundsError, match=fragment):
        parse_rounds(text)


@pytest.mark.parametrize("algorithm", ALGORITHMS, ids=lambda a: a.key)
def test_run_benchmark_reports_consistent_timings(algorithm):
    result = run_benchmark(algorithm, 50, seed=1)
    assert result.algorithm is algorithm
    assert result.rounds == 50
    assert result.started <= result.ended
    assert result.total_ms > 0
    assert result.shuffles_per_second > 0


def test_run_benchmark_refuses_out_of_range_rounds():
    with pytest.raises(RoundsError):
        run_benchmark(ALGORITHMS[0], 0)
    with pytest.raises(RoundsError):
        run_benchmark(ALGORITHMS[0], 10_001)


def fake_result(key: str, total_ms: float) -> BenchResult:
    start = datetime(2026, 1, 1, 12, 0, 0)
    return BenchResult(ALGORITHMS_BY_KEY[key], 100, start, start + timedelta(milliseconds=total_ms), total_ms)


def test_analyse_finds_fastest_and_slowest():
    verdict = analyse([fake_result("xorshift", 30), fake_result("builtin", 10), fake_result("well512a", 80)])
    assert verdict.fastest.algorithm.key == "builtin"
    assert verdict.slowest.algorithm.key == "well512a"
    assert verdict.speedup == pytest.approx(8.0)


def test_analyse_needs_two_algorithms():
    assert analyse([]) is None
    assert analyse([fake_result("builtin", 10)]) is None
