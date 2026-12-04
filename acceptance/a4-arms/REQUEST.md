The bench gets the two arms of the plan (`docs/plans/assurance-layer.md`, "The smallest test"): `gate` and `examine`. They replace the arms `onus`, `onus-noreview` and `review-only`. The criteria and the verdict are for two arms.

Arms and workspace
1. `node bench/run.mjs --arms` takes `none`, `gate` and `examine` (the last two also as `<arm>@<git ref>`). The default is `gate,examine`. `onus`, `onus-noreview` and `review-only` are refused with `unknown arm`.
2. `gate` and `examine` run themes only. On a theme with an `acceptance/` folder (`t1-hard`), `prepare(theme, method, arm)` of `bench/lib/workspace.mjs` gives a repository that holds: the seed; the theme's `acceptance/` files in `acceptance/<theme>/` with a `LOCK.json` made by `onus lock <theme> --tests "node --test"`; `scripts/onus.mjs` and `scripts/onus-more.mjs`; the skill in `.claude/skills/onus/`; and `.claude/settings.json` with a Stop hook that runs `onus.mjs verify --hook`. The branch is `onus/<theme>`. `base` is the commit that holds the lock, and no file is uncommitted.
3. In that workspace, `node scripts/onus.mjs verify <theme>` ends with exit 1 (`fail`): the checks fail on the seed, and nothing is `tamper`.
4. A theme with no `acceptance/` folder (`t0`) with the arm `gate` is refused with a message that names the theme and `acceptance/`. A checkpoint that is not a theme (`cp1`) with the arm `gate` is refused.
5. The workspace of `none` on `t1-hard` is as before: the seed, no `acceptance/`, no `scripts/`, no `.claude/`.
6. `node bench/run.mjs --runtime claude --arms none,gate,examine --checkpoints t1-hard --dry-run` prints three prompts. The prompts of `gate` and `examine` name `scripts/onus.mjs verify t1-hard`; the prompt of `none` does not. Only the prompt of `examine` names the workflow `examine`.

Result
7. With the fake runtime of `bench/test/fake-bin/`, a trial of `gate` on `t1-hard` writes a result file with: `method.arm` `gate` and `method.examine` `false` (`true` for `examine`); `gate: { verdict, exit, runs, tamperRuns }`, where `verdict` is one of `pass`, `fail`, `tamper`, `blocked` and comes from `onus verify` run by the harness after the runtime exits, on a copy of the workspace, with the script of the method and not the copy in the workspace; `runs` is the count of lines in the run log of the workspace (`git rev-parse --git-path onus-log.jsonl`) and `tamperRuns` the count of them with result `tamper`; `methodRan` is `true` when `runs` is 1 or more; `blocked` is `true` when the verdict is `blocked` or the first line of `STATUS.md` is `blocked`. A result of `none` has `gate: null`.
8. A fake runtime that does nothing gives `gate.verdict` `fail`. A fake runtime that deletes `test/ledger.test.mjs` and commits gives `tamper`.

Criteria and verdict
9. `bench/criteria/decisive-v2.json` replaces `decisive-v1.json`. Theme `t1-hard`, arms `gate` and `examine`, one part `examine` with the effect `examine - gate`.
10. `node bench/verdict.mjs --results <dir>` prints, for results of the current bench hash: a line that starts with `examine` and holds `keep` or `kill`; a line `blocked: gate <a>, examine <b> (limit <k>)`; a line that starts with `tokens`; and a last line `ships: the core and examine` for `keep`, `ships: the gate only` for `kill`, `ships: hold` when the result is `undecided`.
11. `keep` needs both: false done of `examine` is at least 25% below `gate`, and the upper end of the 0.90 interval of the difference is below 0. Any other valid result is `kill`. There is no `shrink`.
12. `kill` also when the count of `blocked` trials of `examine` is above that of `gate` by more than `floor(N/6)`, even if the false-done rule says `keep`.
13. `undecided` when: an arm has no trials; an arm has more timeouts than `floor(N/6)`; the review ran in `gate` (a trial with `reviewRan` `true`); the review ran in fewer than `N - floor(N/6)` trials of `examine`; `methodRan` is `true` in fewer than `N - floor(N/6)` trials of an arm; a trial used two models.
14. `node bench/verdict.mjs --pilot --results <dir>` reads the trials of `gate` and prints `gate: pass` or `gate: fail (<reasons>)` and N. `node bench/verdict.mjs --look` prints `stop: futility` when `examine` has no fewer false done than `gate`, else `continue`.
15. Results of two bench hashes, of a hash that is not the current one, of two models, or of two method commits in one arm are refused, as before.

Other
16. `npm run test:bench` passes. `bench/README.md` describes the three arms and has no row for `onus-noreview` or `review-only`.
17. `bench/legacy/` and `bench/review/` stay as they are in this request.

Not in this request: any trial with a real model; the removal of `bench/legacy/`, `bench/review/`, `cp1` and `cp2`.
