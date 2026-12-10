# Workflow: sprint

## When

A request is too large for one PR. Cut it into sprints of `/onus`
requests, each one idea to try, in the order a person learns the project.

## Proof

- Each request has evidence, and locked checks that fail before its work.
- `onus ci` on the sprint's PR verifies each again; `onus note` passes.

## Steps

1. Cut the branch `sprint/<name>` from the default branch, or from the
   last sprint branch while its PR is still open.
2. Do each request with the skill; its PR has `sprint/<name>` as base.
   Merge it there when its statuses are green.
3. Then follow the workflow `examine` one time, on the diff of the whole
   sprint branch: `onus examine <last request> --base <default branch>`.
   Fix each kept finding in a PR into `sprint/<name>`.
4. Write `notes/<name>.md`, 40 lines at most, with the parts **Adds**,
   **Why this shape**, **Ideas** (1 to 3), **Choices**, **Try it** (5
   minutes), **Evidence**, **Not done**, **Protected files**.
5. Run `onus note notes/<name>.md` until it passes. Commit the note.
6. Open one PR, `sprint/<name>` into the default branch. Its body starts
   with the page of the sprint, the output of `onus brief --sprint`, first;
   then the note. Post the evidence file of each request as a comment.
7. Do not merge this PR: the owner reads the note and merges. Start the
   next sprint from this branch; the run does not wait.

## Note

The sprint note is the report: each claim says measured, inferred or not verified.

## Reply

- The result line of `onus ci` on the sprint's PR.
- The link to the sprint's PR.
- What no check proves, in one line.
