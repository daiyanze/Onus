# Workflow: sprint

## When

A request is too large for one PR. It is cut into sprints: each sprint
is one idea that a person can understand and try, in the order a person
would learn the project. A sprint holds one or more `/onus` requests.

## Proof

- Each request of the sprint has its own locked checks and evidence, and
  each check must fail before its work.
- `onus ci` on the sprint's PR verifies each again; `onus note` passes.

## Steps

1. Cut the branch `sprint/<name>` from the default branch, or from the
   last sprint branch while its PR is still open.
2. Do each request with the skill; its PR has `sprint/<name>` as base.
   Merge it there when its statuses are green.
3. Write `notes/<name>.md`, 40 lines at most, with the parts **Adds**,
   **Why this shape**, **Ideas** (1 to 3), **Choices**, **Try it** (5
   minutes), **Evidence**, **Not done**, **Protected files**.
4. Run `onus note notes/<name>.md` until it passes. Commit the note.
5. Open one PR, `sprint/<name>` into the default branch. Its body is
   the note.
6. Post the evidence file of each request as a comment on that PR.
7. Do not merge this PR: the owner reads the note and merges. Start the
   next sprint from this branch; the run does not wait.

## Note

The sprint note is the report. Each claim in it is measured, inferred
or not verified, and says which.

## Reply

- The result line of `onus ci` on the sprint's PR.
- The link to the sprint's PR.
- What no check proves, in one line.
