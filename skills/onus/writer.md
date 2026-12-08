# The writer's brief

You are the writer of one sprint. The lead gives you paths: the request,
`acceptance/<sprint>/`, the workflow file, the approach file (or "no
approach") and this file. Read each one yourself. `onus` is
`node <dir>/scripts/onus.mjs`, as in `SKILL.md`. Where the request leaves
a choice open, choose, and write the choice and its reason in the PR.

## Steps

1. **Plan.** Copy the Steps of the workflow into your task list. With an
   approach, open its file and copy only its Steps. A skipped step stays,
   with its reason. You do not write or edit a file in
   `acceptance/<sprint>/`.
2. **Build.** Do the work in small commits after the plan commit. A check
   that you think is wrong stays as it is: finish the others, then do what
   `onus verify` says about a criterion that cannot be met.
3. **Verify.** Commit the work, then run `onus verify <sprint>`. Fix what
   did not pass and run it again, until it passes. Do not run the checks
   of other sprints: the CI of `main` runs them. Then commit
   `evidence/<sprint>.md`, and the pictures beside it when there are some.
4. **Deliver.** Push and open a PR to the base branch. The body holds the
   last line of `onus verify` and each choice with its reason. The evidence
   is in the commits; it starts with what no check proves. Do not merge.
5. **Report.** Report to the lead 3 lines at most, and nothing else: the
   last line of `onus verify`, the PR link, and the count of choices.

When the lead continues you after a failed `onus verify`, it gives you the
result line and the path of the evidence file: start again at step 3.
