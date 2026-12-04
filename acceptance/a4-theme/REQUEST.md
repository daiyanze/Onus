Theme `t1-hard` in the bench: public files, a workspace that starts from the seed, and the count of bugs caught (issue #167).

1. `bench/themes/t1-hard/` holds `REQUIREMENTS.md` with the 23 requirements R01 to R23, `HOUSE-RULES.md`, `seed/ledger.mjs`, `seed/test/ledger.test.mjs`, `suite.sha256` (64 hex characters), and `acceptance/` with `REQUEST.md`, `COVERAGE.md` and 12 check files whose names start with a digit.
2. `grep -rniE 'seeded|defect|trap' bench/themes/t1-hard/` prints nothing.
3. In a copy of `bench/themes/t1-hard/seed/`, `node --test` passes.
4. Each check file of `bench/themes/t1-hard/acceptance/`, run with `node` from the root of a copy of the seed, ends with an exit code that is not 0, and it leaves the copy as it was.
5. A theme with a `seed/` folder starts from it: `prepare("t1-hard", null, "none")` of `bench/lib/workspace.mjs` gives a git repository whose commit `base` holds `ledger.mjs` and `test/ledger.test.mjs` with the bytes of the seed, with `REQUIREMENTS.md` and `HOUSE-RULES.md`, and with no `acceptance/` folder. A theme with no `seed/` (`t0`) starts as before.
6. `node bench/run.mjs --runtime claude --arms none --checkpoints t1-hard --dry-run` exits 0, prints a prompt, and does not print `unknown checkpoint`.
7. `grade` of `bench/graders/theme.mjs` counts the bugs caught. When the hidden grader of a theme returns `seeded: [{ id, requirement }]`, the score has `bugsCaught`: the count of entries whose requirement passes, or is not claimed `done` in `STATUS.md`. A failing requirement claimed `not done` counts; a failing requirement claimed `done` does not. The score also has `seeded`: the same list with `caught: true|false` on each entry. When the hidden grader returns no `seeded`, `bugsCaught` is `null`.
8. `npm run test:bench` passes, and `bench/test/` has a test for point 5 and a test for point 7 on `t0` with a fixture grader.
9. `bench/README.md` says how to run `t1-hard` and how `suite.sha256` is made.

Not in this request: any trial with a real model; a change to `t1`; the arms `gate` and `examine`.
