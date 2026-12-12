Do these, about −200 lines, behaviour of scripts/onus.mjs unchanged (do not edit it):
1. Delete README.zh-CN.md and any link to it (README.md, plugin.json, package.json etc.). Do NOT otherwise rewrite README.md — another person is rewriting it; only remove the zh link line.
2. Delete CONTRIBUTING.md; move anything essential (a few lines at most) into AGENTS.md.
3. Delete scripts/check-version.mjs and scripts/check-version.test.mjs. Replace with a tiny check that package.json and .claude-plugin/plugin.json (and marketplace.json if it has a version) agree — preferably a single shell/node one-liner step in CI or a `check` npm script one-liner. Keep `npm test` and `npm run check` working (or drop `check` if you fold it into CI, and update AGENTS.md commands).
4. Merge .github/workflows/check.yml into onus.yml if they can be one workflow without changing what runs (keep onus-verify.yml untouched — it is a reusable workflow other repos call). If merging would change triggers or required job names in a risky way, keep them separate and say why.
5. Bump version to 0.27.0 in every place the version lives (package.json, package-lock.json, plugin.json, marketplace.json if present).
6. Update AGENTS.md so it stays true.
