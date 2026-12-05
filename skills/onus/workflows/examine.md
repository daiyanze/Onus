# Workflow: examine

## When

The request is to judge work that exists: a PR, a diff or a commit. No
code is fixed in this workflow.

## Proof

- Each finding is a check that fails on that code now. `onus lock --add`
  runs it, refuses one that passes, and counts it as dropped.
- The evidence gives the two counts: findings kept as checks, findings
  dropped. No finding gives clean evidence.

## Steps

1. Start one examiner: a subagent with no writer context, in the
   foreground. Give it the diff, the request, the evidence file, and
   "The author's brief" of the skill.
2. The examiner looks first for behaviour that no check covers, then at
   the code.
3. For each finding the examiner writes one check that fails at `HEAD`.
4. `onus lock <sprint> --add <file>` for each check. Remove the file of
   a check that was refused. Commit `acceptance/<sprint>/`.
5. `onus verify <sprint>`. Commit `evidence/<sprint>.md`.
6. At most 2 rounds. A finding that is still open after round 2 goes in
   the report as `not settled`.

## Note

- The count of findings kept and dropped, from the evidence.
- Each kept finding in one line, with its check file.
- Each `not settled` finding.

## Reply

- The result line of `onus verify`.
- The counts: findings kept, dropped and `not settled`.
- The kept finding that matters most, with its check file.
