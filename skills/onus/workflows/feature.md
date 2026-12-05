# Workflow: feature

## When

The request asks for behaviour that the project does not have now. This
is the default workflow.

## Proof

- Each check fails at the plan commit, because the behaviour is not
  there. `onus lock` keeps the failing output.
- Each check passes at the head of the PR.
- The project's tests pass at the head, and no test is gone.

## Steps

1. The author writes one check for each criterion of the request.
2. `onus lock <sprint> --tests "<test command>"`, then the plan commit.
3. Build one criterion at a time. Each unit of work ends when one more
   check passes.
4. Add tests for the new behaviour to the project's own tests. A
   project with no tests: skip this step; the locked checks are the
   proof.
5. `onus verify <sprint> --base <base branch>` until it passes.
6. Commit `evidence/<sprint>.md`, open the PR.

## Note

- What the project does now that it did not do before, in one line.
- The result line of `onus verify`.
- What no check proves: the first part of the evidence.
- Each choice the writer made, with its reason.

## Reply

- The result line of `onus verify`.
- The link to the PR.
- The count of lines that no check proves, and the largest one.
- One choice that the owner would not expect, when there is one.
