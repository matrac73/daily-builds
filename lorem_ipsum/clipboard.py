"""Copy text to the system clipboard using the platform's native tool."""

from __future__ import annotations

import shutil
import subprocess
import sys


class ClipboardError(RuntimeError):
    """Raised when no clipboard tool is available or the tool fails."""


def _clipboard_command() -> list[str] | None:
    if sys.platform == "win32":
        return ["clip"]
    if sys.platform == "darwin":
        return ["pbcopy"]
    candidates = (
        ["wl-copy"],
        ["xclip", "-selection", "clipboard"],
        ["xsel", "--clipboard", "--input"],
    )
    return next((cmd for cmd in candidates if shutil.which(cmd[0])), None)


def copy(text: str) -> None:
    command = _clipboard_command()
    if command is None:
        raise ClipboardError("no clipboard tool found (install wl-copy, xclip or xsel)")
    try:
        subprocess.run(command, input=text.encode("utf-8"), check=True)
    except (OSError, subprocess.CalledProcessError) as exc:
        raise ClipboardError(f"clipboard command failed: {exc}") from exc
