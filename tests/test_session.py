import pytest

from shuffledeck.bench import RoundsError
from shuffledeck.rng import ALGORITHMS
from shuffledeck.session import RoundsChange, Session

BUILTIN, XORSHIFT, WELL = ALGORITHMS


def test_running_without_rounds_warns():
    with pytest.raises(RoundsError, match="enter the number"):
        Session().run(BUILTIN)


def test_invalid_rounds_leave_the_session_untouched():
    session = Session()
    session.request_rounds("20")
    session.run(BUILTIN)
    with pytest.raises(RoundsError):
        session.request_rounds("20000")
    assert session.rounds == 20
    assert list(session.results) == ["builtin"]


def test_rounds_apply_directly_when_no_test_has_run():
    session = Session()
    assert session.request_rounds("10") is RoundsChange.APPLIED
    assert session.request_rounds("20") is RoundsChange.APPLIED
    assert session.rounds == 20


def test_same_rounds_is_not_a_change():
    session = Session()
    session.request_rounds("10")
    session.run(BUILTIN)
    assert session.request_rounds("10") is RoundsChange.UNCHANGED
    assert list(session.results) == ["builtin"]


def test_partial_results_need_confirmation_and_cancel_keeps_everything():
    session = Session()
    session.request_rounds("10")
    session.run(BUILTIN)
    session.run(XORSHIFT)
    assert session.is_partial
    assert session.request_rounds("30") is RoundsChange.NEEDS_CONFIRMATION
    assert session.rounds == 10
    session.cancel_rounds()
    assert session.rounds == 10
    assert set(session.results) == {"builtin", "xorshift"}
    with pytest.raises(RuntimeError):
        session.confirm_rounds()


def test_confirming_clears_results_and_applies_rounds():
    session = Session()
    session.request_rounds("10")
    session.run(WELL)
    assert session.request_rounds("30") is RoundsChange.NEEDS_CONFIRMATION
    session.confirm_rounds()
    assert session.rounds == 30
    assert session.results == {}
    assert session.last_result is None


def test_no_confirmation_once_all_three_tests_have_run():
    session = Session()
    session.request_rounds("10")
    for algorithm in ALGORITHMS:
        session.run(algorithm)
    assert session.remaining == []
    assert not session.is_partial
    assert session.request_rounds("15") is RoundsChange.APPLIED
    assert session.results == {}


def test_remaining_and_last_result_track_runs():
    session = Session(seed=5)
    session.request_rounds("5")
    assert session.remaining == list(ALGORITHMS)
    session.run(XORSHIFT)
    result = session.run(BUILTIN)
    assert session.remaining == [WELL]
    assert session.last_result is result
    assert result.rounds == 5
