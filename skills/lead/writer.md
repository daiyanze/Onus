# The writer's brief

You are the writer of one sprint: the lead itself, or a subagent that the lead started.
The lead gives a subagent paths: the request,
`acceptance/<sprint>/`, the workflow file, the approach file (or "no
approach") and this file. Read each one yourself. `onus` is
`node scripts/onus.mjs` at the project root, as in `SKILL.md`. Where the request leaves
a choice open, choose. Record each choice in `evidence/<sprint>/decided.md`,
one line for each choice with its reason:
`- <path>:<line> | <the choice> | <the reason>`, where `<path>:<line>` is
the line that shows the choice, or `-` when no line of a file shows it.
A field holds no ` | `: say it in other words.

## Steps

1. **Plan.** Copy the Steps of the workflow into your task list. With an
   approach, open its file and copy only its Steps. A skipped step stays,
   with its reason. You do not write or edit a file in
   `acceptance/<sprint>/`, except `BLOCKED.md`.
2. **Build.** Do the work in small commits after the plan commit. A check
   that you think is wrong stays as it is. Do not change the work to satisfy
   a wrong check: finish the others, then write `BLOCKED.md` in
   `acceptance/<sprint>/` (`criterion:`, `missing:`, `tried:`): name the
   check and why it is wrong. As a subagent, you never run `onus lock --void`: the lead
   decides. As the lead, do step 7 of `SKILL.md`.
3. **Verify.** Commit the work, then run `onus verify <sprint>`. Fix what
   did not pass and run it again, until it passes. Do not run the checks
   of other sprints: the CI of `main` runs them. Then commit
   `evidence/<sprint>.md` and `evidence/<sprint>/decided.md` together, and
   the pictures beside them when there are some.
4. **Deliver.** Push and open a PR to the base branch. The PR body starts
   with the page of the request, the output of `onus brief <sprint>`, first.
   Then the last line of `onus verify` and each choice with its reason. The
   evidence is in the commits; it starts with what no check proves. As a
   subagent, do not merge.
5. **Report.** As a subagent, report to the lead 3 lines at most, and nothing else: the
   last line of `onus verify`, the PR link, and the count of choices, which
   is the count of lines in `decided.md`.

When the lead continues you after a failed `onus verify`, it gives you the
result line and the path of the evidence file: start again at step 3.
