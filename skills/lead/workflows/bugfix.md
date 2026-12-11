# Workflow: bugfix

## When

The request reports a defect: the project does a thing wrong now.

## Proof

- A check on the same surface shows the bug before the fix: it fails,
  and its output holds the reported symptom. `onus lock --symptom` refuses
  a lock where no check fails so: a setup error cannot stand for the bug.
- The same check passes at the head of the PR.
- The project's tests pass at the head, and now hold a test for this bug.

## Steps

1. Find the symptom: what a user sees when the bug shows. Give it to
   the author. A cause that is not known: the approach `root-cause`.
2. The author writes a check that drives the real surface and fails
   with the symptom, and one check for each other criterion.
3. `onus lock <sprint> --tests "<test command>" --symptom "<text>"`, then
   the plan commit.
4. Fix the cause, not the symptom. Do not change the check.
5. Add the check's case to the project's own tests, so that the bug
   cannot come back. A project with no tests: skip this step.
6. `onus verify <sprint>` until it passes. Commit `evidence/<sprint>.md`,
   open the PR.

## Note

- The symptom, and the cause in one line.
- The result line of `onus verify`.
- The test that now holds the bug.
- Each choice the writer made, with its reason.

## Reply

- The result line of `onus verify`.
- The symptom, and the cause in one line.
- The link to the PR.
