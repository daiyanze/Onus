# Evidence: m1-replay

**pass** · 4 of 4 checks pass · head 4013181+changes · plan 6b7ea9f · lock 6422e0930133
2026-12-07T23:57:10.489Z · onus 0.20.0 · node v22.23.5 · runtime unknown · model unknown

Levels, stated by the author (no script sees if a check drives the real thing): 0 surface, 0 test, 4 structure.
Each check is a structure check: no check drives the real surface or runs a behaviour test.

Size: 98 lines added, 0 removed, 1 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: For each sprint in the history: make a copy of the commit that first holds its evidence; put the work of the sprint back to its plan commit (as `onus probe` takes it); run the test command of its lock one time. (No check re-runs the replay: checks 1 and 2 see the list of sprints and a result for each, not how the result was made.)
- not verified: the count whose removed work the test command of the time sees (red), the count that it does not see (green). (Check 2 proves the counts agree with the note's own sprint-by-sprint results; that each result is true needs the replay again.)
- not verified: and the minutes. (Check 3 sees a number greater than 0, not the time the replay took.)
- not verified: A measure, no new command and no new rule. Change no rule from these numbers. (Check 4 proves no script, skill, workflow or rule file changes in this work; a later change by the owner is out of its reach.)
- not covered: No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it. (A rule on the checks, not on the work; no check of this sprint runs it.)

Approach: `investigate`

## Request

> Build issue #351 of daiyanze/Onus: plan revision 12, part B, item 9 (`docs/plans/assurance-layer.md`). A measure, no new command and no new rule.
> 
> 9. A replay, one time. For each sprint in the history: make a copy of the commit that first holds its evidence; put the work of the sprint back to its plan commit (as `onus probe` takes it); run the test command of its lock one time. Use a script that is not committed. Write the result to `notes/M1-replay.md`: the count of sprints, the count whose removed work the test command of the time sees (red), the count that it does not see (green), the count that could not run (with the reason), and the minutes. Change no rule from these numbers.
> 
> No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.

## Project tests: pass

`npm test`

## Passed

### 1-sprints.mjs: pass

Before, at the lock (1):
```
not met: notes/M1-replay.md is not there
```
Now (0):
```
notes/M1-replay.md: sprints: 59, each with one result; the history has 59 sprints with a lock and evidence at 88dfa61, 59 at HEAD
```

### 2-results.mjs: pass

Before, at the lock (1):
```
not met: notes/M1-replay.md is not there
```
Now (0):
```
notes/M1-replay.md: red 26 + green 31 + could not run 2 = sprints 59, as sprint by sprint; each that could not run has a reason; 2 locks with no test command are among them
```

### 3-minutes.mjs: pass

Before, at the lock (1):
```
not met: notes/M1-replay.md is not there
```
Now (0):
```
notes/M1-replay.md: minutes: 13.5
```

### 4-no-change.mjs: pass

Before, at the lock (1):
```
not met: notes/M1-replay.md is not there
```
Now (0):
```
the work since origin/sprint/M1 changes 10 paths, each in notes/M1-replay.md, findings/, evidence/ or acceptance/m1-replay/; no script, skill, workflow or rule
```
