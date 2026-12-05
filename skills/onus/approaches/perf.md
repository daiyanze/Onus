# Approach: perf

## When

A number must get better.

## Steps

1. Say what limits the number, before the measure: the line `limit:`
   in `findings/<sprint>.md`, in its own commit. Workflow: `feature`.
2. Record a baseline: run the `command` of
   `acceptance/<sprint>/baseline.json` and write your number below the
   limit, as `baseline:`. The author made that file; do not edit it.
3. Change one thing, the cheapest first, in one commit.
4. Measure again with the same command and write the number, as
   `after:`. No gain: revert the commit. Go to step 3 until
   `onus verify` passes.

## Proof

- The author records `acceptance/<sprint>/baseline.json` at the plan
  commit, from the code as it is:

  ```
  { "command": "<the measure; it prints one number>",
    "machine": "<os, cpu, count of cores>", "runs": 9,
    "median": 0, "spread": 0, "margin": "<the target, for example -10%>" }
  ```

- `margin` is stated before the work, with its direction. `spread` is
  the largest distance of a run from the median.
- One check runs the same measure at the head, `runs` times, and takes
  the median. It fails unless the median beats the baseline by the
  margin and by more than the spread. It fails at the plan commit,
  where the code is the baseline.
- The check prints one line with the command, the machine, the count
  of runs and both numbers. The evidence keeps that line.
- On a machine that is not the `machine` of the file, the recorded
  median does not judge. The check measures a clean copy of the plan
  commit there, compares with that number, and says so in its line.

## Do not

Parts of the source that are not taken:

- Do not use the source's trace tools and its control skill. Onus
  ships none; the measure is one command that prints one number.
- Do not hand the fix to another agent and review its diff. The core
  has no reviewer; the check judges the number.
- Do not put two changes in one measure. The number cannot say which
  one helped.
- Do not report a result that is not clear as a gain. The check ends
  with exit 0 or it does not.

## Source

pstack `perf-issue` (`cursor/plugins` at `a0ddd1a`,
`pstack/skills/poteto-mode/playbooks/perf-issue.md`), for the order of
the steps only. No text is copied. The source states no proof:
`Proof` is new work.
