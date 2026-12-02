import subprocess

import pytest

from lorem_ipsum import clipboard, generate, render
from lorem_ipsum.cli import main


def test_default_prints_five_paragraphs(capsys):
    assert main(["--seed", "1"]) == 0
    assert capsys.readouterr().out == render(generate(5, seed=1)) + "\n"


def test_count_unit_and_no_classic(capsys):
    assert main(["12", "--unit", "words", "--seed", "9", "--no-classic"]) == 0
    expected = generate(12, "words", seed=9, classic=False)[0]
    assert capsys.readouterr().out.strip() == expected


def test_html_format(capsys):
    assert main(["2", "-f", "html", "-s", "3"]) == 0
    lines = capsys.readouterr().out.splitlines()
    assert len(lines) == 2
    assert all(line.startswith("<p>") and line.endswith("</p>") for line in lines)


@pytest.mark.parametrize("argv", [["0"], ["1001"], ["abc"], ["2", "--unit", "pages"]])
def test_invalid_arguments_exit_with_usage_error(argv, capsys):
    with pytest.raises(SystemExit) as excinfo:
        main(argv)
    assert excinfo.value.code == 2
    assert "usage:" in capsys.readouterr().err


def test_copy_sends_output_to_clipboard(monkeypatch, capsys):
    copied = []
    monkeypatch.setattr("lorem_ipsum.cli.copy", copied.append)
    assert main(["2", "--seed", "5", "--copy"]) == 0
    captured = capsys.readouterr()
    assert copied == [render(generate(2, seed=5))]
    assert "seed 5" in captured.err


def test_copy_failure_returns_error_code(monkeypatch, capsys):
    def fail(_text):
        raise clipboard.ClipboardError("no clipboard tool found")

    monkeypatch.setattr("lorem_ipsum.cli.copy", fail)
    assert main(["1", "--copy"]) == 1
    assert "no clipboard tool found" in capsys.readouterr().err


def test_clipboard_pipes_text_to_native_tool(monkeypatch):
    calls = []
    monkeypatch.setattr(clipboard, "_clipboard_command", lambda: ["fake-copy"])
    monkeypatch.setattr(
        subprocess, "run", lambda cmd, **kwargs: calls.append((cmd, kwargs))
    )
    clipboard.copy("lorem")
    assert calls == [(["fake-copy"], {"input": b"lorem", "check": True})]


def test_clipboard_without_tool_raises(monkeypatch):
    monkeypatch.setattr(clipboard, "_clipboard_command", lambda: None)
    with pytest.raises(clipboard.ClipboardError):
        clipboard.copy("lorem")
