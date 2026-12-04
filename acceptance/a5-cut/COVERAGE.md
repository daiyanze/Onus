# Coverage of a5-cut

- not verified: `npm run check`, `npm test` and `npm run test:bench` pass. (Holds today and CI holds it; these checks do not run the three commands.)
- not verified: The bench still installs them for its old arms, from `bench/legacy/skills/`, until the bench has its new arms (sprint A4). (Check 3 sees the folders and the path named in `bench/lib/method.mjs`; it runs no bench arm.)
- not covered: `check-agent-files.mjs` and its test stay as this repository's CI, in `scripts/`.
- not verified: The output style moves to `output-styles/onus.md`. (Check 4 follows the path in `plugin.json`, whatever it is.)
- not verified: `AGENTS.md` says that work in this repository goes through `/onus`. (Text check: `/onus` is named; the sentence around it is not judged.)
- not verified: `skills/petition` names no skill that is gone as a thing the project has. (Text check on names in backticks.)
- not verified: `package.json`, `.github/workflows/check.yml`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` and `AGENTS.md` name only what is there. (Checks 4 and 5 look for the removed skills' names and paths only, not every name.)
