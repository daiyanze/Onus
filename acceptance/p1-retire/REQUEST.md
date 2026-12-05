Sprint P1, part 0: retire a locked check that holds only for its own PR.

`acceptance/plan-r8/1-revision-8.mjs` fails when any file under `skills/` or `scripts/` differs from commit 92bf6a4. So the CI step "Each locked check of each sprint still passes" (`.github/workflows/check.yml`) fails for every PR after it that changes a skill or a script.

- `acceptance/RETIRED.md`: one line for each retired check, `- <path of the check>: <reason>`. It holds `acceptance/plan-r8/1-revision-8.mjs`.
- The CI step skips each check on that list and prints one line for each check it skips. It still fails on any other check that fails.
- No locked file changes.

Rules for this work:
- `npm run check` passes.
- No new skill, no new dependency.
