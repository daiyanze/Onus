Build issue #346 of daiyanze/Onus: plan revision 12, part B, items 1, 2 and 6 (`docs/plans/assurance-layer.md`).

1. The history step. The step "Each locked check of each sprint still passes" of `.github/workflows/check.yml` runs only for a push to `main` and for a pull request whose base is `main`. The name of the step and its script do not change: locked checks read them.
2. The writer. `skills/onus/writer.md` says: the writer runs `onus verify` of its own sprint, and not the checks of other sprints. `writer.md` stays at 40 lines or fewer.
6. The caller. `.github/workflows/onus.yml` does not set `probe`. The job `probe` of `.github/workflows/onus-verify.yml` and its inputs stay. The owner agreed (chat, 2026-12-07) that the check `acceptance/n2-gate/4-caller.mjs` is retired for this: it gets its line in `acceptance/RETIRED.md` with the words "owner, chat, 2026-12-07".

Show it: the condition of the history step, read from `check.yml` and evaluated with the event of each case, is true for a push to `main` and for a pull request to `main`, and false for a push to `sprint/x` and for a pull request to `sprint/x`.

No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.
