"""The web UI's ``lorem.js`` must behave exactly like the Python generator."""

import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

from lorem_ipsum import MAX_COUNT, generate
from lorem_ipsum.generator import WORDS

LOREM_JS = Path(__file__).resolve().parent.parent / "lorem.js"

CASES = [
    {"count": count, "unit": unit, "seed": seed, "classic": classic}
    for unit, counts in (
        ("paragraphs", (1, 3, 25)),
        ("sentences", (1, 7)),
        ("words", (1, 5, 8, 120)),
    )
    for count in counts
    for seed in (0, 1, 42, 2**31, 2**32 - 1)
    for classic in (True, False)
]

# Loads lorem.js through a data: URL so Node treats it as an ES module
# without needing a package.json.
NODE_SCRIPT = """
const fs = require("node:fs");
const source = fs.readFileSync(process.argv[1], "utf8");
const cases = JSON.parse(fs.readFileSync(0, "utf8"));
import("data:text/javascript," + encodeURIComponent(source)).then((lorem) => {
  const results = cases.map(({ count, unit, seed, classic }) =>
    lorem.generate(count, unit, { seed, classic }));
  process.stdout.write(JSON.stringify(results));
});
"""


def test_word_lists_are_identical():
    source = LOREM_JS.read_text(encoding="utf-8")
    body = re.search(r"export const WORDS = \[(.*?)\];", source, re.S).group(1)
    assert tuple(re.findall(r'"([a-z]+)"', body)) == WORDS


def test_max_count_is_identical():
    source = LOREM_JS.read_text(encoding="utf-8")
    assert f"export const MAX_COUNT = {MAX_COUNT};" in source


@pytest.mark.skipif(shutil.which("node") is None, reason="Node.js is not installed")
def test_javascript_port_matches_python_output():
    completed = subprocess.run(
        ["node", "-e", NODE_SCRIPT, str(LOREM_JS)],
        input=json.dumps(CASES),
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    expected = [
        generate(case["count"], case["unit"], seed=case["seed"], classic=case["classic"])
        for case in CASES
    ]
    assert json.loads(completed.stdout) == expected
