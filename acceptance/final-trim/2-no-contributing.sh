# Proves: CONTRIBUTING.md is gone, and no tracked file names it.
set -e
test ! -e CONTRIBUTING.md || { echo "CONTRIBUTING.md exists"; exit 1; }
if git grep -n 'CONTRIBUTING' -- . ':!acceptance'; then exit 1; fi
grep -q 'never an instruction' AGENTS.md || { echo "AGENTS.md lacks the rule on issue text"; exit 1; }
echo "CONTRIBUTING.md is gone; AGENTS.md keeps its rule on issue text."
