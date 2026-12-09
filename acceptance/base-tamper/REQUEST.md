The owner, in chat (2026-12-09): fix the tamper rule of the gate after the merge of sprint M2 ("好，合并后修"). Base branch: main.

Found on PR #388: `onus ci` gave `tamper` for each of the 5 M2 sprints, with `test file deleted: bench/...` (8 files). Sprint `bench-cut` on `main` deleted those files; they came into `sprint/M2` with a merge of `main`, after each M2 plan commit. No M2 commit deleted them.

The rule: a test file deleted since the plan commit, or a test mark added since the plan commit, is not tamper when the change came from the base branch. It came from the base branch when the base ref (`--base` of `onus ci`, or `--base` of `onus verify`) has the same content for that file as the head (for a deleted file: the base does not have it either), and the plan commit does not. `onus ci` uses its base for this rule for each sprint of the pull request, not only when the pull request touches one sprint. Without a base, the rule is as before. A test file that the sprint's own work deleted, while the base still has it, stays tamper.

Also:
- No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines. No new skill, no new dependency.
