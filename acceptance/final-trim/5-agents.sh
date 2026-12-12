# Proves: AGENTS.md names no file that the trim removed.
set -e
if grep -nE 'check-version|CONTRIBUTING|zh-CN' AGENTS.md; then exit 1; fi
echo "AGENTS.md names no removed file."
