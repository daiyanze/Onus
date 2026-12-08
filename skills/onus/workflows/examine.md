# Workflow: examine

## When

Judge work that exists: one request, or a whole sprint branch. Fix no code.

## Proof

- Each finding is a check that fails on that code now. `onus lock --add`
  runs it, refuses one that passes, and counts it as dropped.
- The evidence gives the counts of findings kept and dropped, and how
  the examiner was started. No finding gives clean evidence.

## Steps

1. `onus examine <sprint> --base <ref>`, `<ref>` the base of one request
   or the default branch for a sprint branch. `ONUS_EXAMINER` starts as a
   shell command, the prompt in `$ONUS_PROMPT`; else a foreground subagent
   with no writer context gets the printed prompt.
2. The examiner reads the report of `onus probe` first, then looks for
   behaviour that no check covers, then at the code.
3. For each finding the examiner writes one check that fails at `HEAD`.
   A finding that is not kept gets one line, with the word `not-true`,
   `no-check` (true, and no check can fail for it) or `out-of-request`:
   `onus examine <sprint> --drop "<finding>" --why <word>`.
4. `onus lock <sprint> --add <file>` for each check; remove a refused one.
5. Commit `acceptance/<sprint>/`, then `onus verify <sprint>`. Commit
   `evidence/<sprint>.md` and `evidence/<sprint>/examine.md`. At most 2
   rounds; a finding open after round 2 goes in the report as `not settled`.

## Note

- The count of findings kept and dropped, from the evidence.
- Each kept finding in one line, with its check file; each `not settled`.

## Reply

- The result line of `onus verify`.
- The counts: findings kept, dropped and `not settled`.
- The kept finding that matters most, with its check file.
