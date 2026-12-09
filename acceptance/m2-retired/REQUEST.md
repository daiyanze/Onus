The owner, in chat (2026-12-09), on sprint M2: "批准那 4 条退役，让 onus ci 读 RETIRED.md" (approve the 4 retirements, and make `onus ci` read RETIRED.md). Base branch: sprint/M2.

`onus ci` reads `acceptance/RETIRED.md`. A locked check whose path is on a line of that file in the form `- acceptance/<sprint>/<file>:` (the same form the history step of `check.yml` reads) does not run in `onus ci` and does not count as a failure; `onus ci` prints one line that names each check it skipped and says it is retired. A check that is not on such a line runs as before. With no `RETIRED.md`, `onus ci` is as before.

Also:
- No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines. No new skill, no new dependency.
