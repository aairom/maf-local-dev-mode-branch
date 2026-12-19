#!/usr/bin/env bash
# Runs the whole test suite. Used by the `test-gate` skill (exit 0 required).
#
# Known open bugs are tagged with `todo:` in the tests (see docs/BUG-REPORT.md). node:test
# reports them as "todo": they are executed and listed, but do not fail the run. When a bug is
# fixed, its todo test starts passing; remove the `todo` option to make it a regression guard.
set -euo pipefail
cd "$(dirname "$0")/.."

command -v node >/dev/null || { echo "node is required (>= 20)"; exit 2; }
python3 tests/extract_vsix.py
node --test --test-reporter=spec "tests/unit/*.test.js"
python3 -m unittest discover -s tests -p "test_*.py" -v
