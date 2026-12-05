# Workflow: plan

## When

The request asks for a revision of a plan in `docs/plans/`. It asks
for no behaviour of a skill or a script.

## Proof

- Each check fails at the plan commit, because the revision is not
  there. `onus lock` keeps the failing output.
- Each check passes at the head: each agreed point is in the plan.
- No skill and no script changes in the PR.

## Steps

1. The author writes one check for each agreed point of the request.
2. `onus lock <sprint> --tests "npm test" --workflow plan`, then the
   plan commit.
3. Write the revision, one point at a time.
4. `onus verify <sprint> --base <base branch>` until it passes.
5. Commit `evidence/<sprint>.md`, open the PR.

## Note

- The revision and its date, in one line.
- The result line of `onus verify`.
- What no check proves: the first part of the evidence.
- Each choice the writer made, with its reason.

## Reply

- The result line of `onus verify`.
- The link to the PR.
- The count of lines that no check proves, and the largest one.
