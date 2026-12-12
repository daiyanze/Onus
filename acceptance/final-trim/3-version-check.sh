# Proves: the old version script is gone; npm run check passes when the versions agree and fails when plugin.json or package-lock.json differs.
set -e
test ! -e scripts/check-version.mjs && test ! -e scripts/check-version.test.mjs || { echo "check-version files exist"; exit 1; }
npm run -s check >/dev/null
d=$(mktemp -d); trap 'rm -rf "$d"' EXIT
cp package.json package-lock.json "$d"; mkdir "$d/.claude-plugin"; cp .claude-plugin/*.json "$d/.claude-plugin/"
(cd "$d" && npm run -s check >/dev/null) || { echo "check fails on agreeing copies"; exit 1; }
sed -i 's/"version": "[^"]*"/"version": "9.9.9"/' "$d/.claude-plugin/plugin.json"
if (cd "$d" && npm run -s check >/dev/null 2>&1); then echo "check passes when plugin.json differs"; exit 1; fi
cp .claude-plugin/plugin.json "$d/.claude-plugin/"; sed -i '0,/"version": "[^"]*"/s//"version": "9.9.9"/' "$d/package-lock.json"
if (cd "$d" && npm run -s check >/dev/null 2>&1); then echo "check passes when package-lock.json differs"; exit 1; fi
echo "npm run check passes on agreeing versions and fails on a different one."
