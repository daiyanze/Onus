# Evidence: hidden-reqs

**pass** · 7 of 7 checks pass · head f8c43c4+changes · plan c14a4f2 · lock bc79177b3c1b
2026-12-11T08:21:42.451Z · onus 0.23.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `1ad6d219e32afc84a5a2e17cc9e8b119b8fc851d`

Levels, stated by the author (no script sees if a check drives the real thing): 5 surface, 2 test, 0 structure.

Size: 113 lines added, 6 removed, 4 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: (1) each id of `map.json` `requirements` that the ticket does not name is a hidden requirement. (Only the form seen in proof-v1, an array of ids, and the ids H1, H2 are tried. An id of map.json with another name, such as `R9` not in the ticket, is not tried.)
- not verified: (2) the result file has a row for each hidden requirement, marked as hidden. (A row counts as marked when a field whose name has `hidden` in it is truthy, or a field has the value `hidden`. The checks do not fix the field's name.)
- not verified: (3) a hidden requirement is claimed `done` unless the trial made no claim. (The no-claim case is seen through `grade(dir, ws)` with `timedOut: true`, not through a real timeout of `bench/run.mjs`: the fake runtime cannot hang on a suite task. The claim given in that case is only seen not to be `done`. A STATUS.md that writes a line for H1 is not tried.)
- not covered: what the hidden requirements do to `pass`, `passed`, `silent` and the report (`report.mjs`, RESULTS.md). The request does not say.
- not verified: (3) in the arm `onus` the rule of `countClaims` applies. (Seen for a gate at `pass` and for no lock; a gate at `fail` is not tried.)
- not verified: (4) a grader with no result for a hidden requirement is an error. (Seen with `--grade-twice` off only.)
- not verified: (5) a task without `map.json`, or whose map.json names only ticket ids, scores exactly as today. (Seen for two trials of F1 and M1 against the numbers and rows of today and against each other; not for a Python task, `--grade-twice` or the arm onus.)
- not verified: (6) the prompt of a trial does not name a hidden requirement. (Seen as no `H1` or `H2` in the prompts of D1; the workspace is not searched for map.json.)
- not verified: (7) bench/README.md says this in the part on suites. (Check 7 reads a paragraph that names map.json and a hidden requirement, and the words false done near `hidden`; it does not judge the text.)
- not verified: (7) the tests of the bench cover it. (Check 7 runs only the test files that name map.json or hidden requirements and an id H1, H2, ...; it sees a test name about hidden requirements. It does not judge what the tests cover. The whole `npm run test:bench` is not run.)

## Request

> A task of a suite can have hidden requirements: requirements that the task's `map.json` lists and its grader grades, but that `ticket.md` does not name (in proof-v1 Set D they are `H1`, `H2`, ...; the ticket lists only `R` lines). Today `bench/graders/suite.mjs` scores only the ids of the ticket (`task.ids`), so a hidden requirement that fails is never a false done. Change the bench so that: (1) each id of `map.json` `requirements` that the ticket does not name is a hidden requirement of the task; (2) the result file has a row for each hidden requirement, marked as hidden, with its actual result from the grader; (3) a hidden requirement is claimed as the trial's silence claims it: `done`, unless the trial made no claim (timeout with no committed STATUS.md); so a failing hidden requirement counts in `falseDone`, and in the arm `onus` the rule of `countClaims` (a gate verdict that is not pass demotes each done) applies to it too; (4) a grader that gives no result for a hidden requirement is an error, as for a ticket requirement; (5) a task without `map.json`, or whose `map.json` names only ticket ids, scores exactly as today; (6) the prompt of a trial does not name a hidden requirement; (7) bench/README.md says this in the part on suites, and the tests of the bench (bench/test/) cover it.

## Project tests: pass

`npm test && npm run test:bench`

## Passed

### 1-hidden-rows.mjs: pass

Before, at the lock (1):
```
FAIL: the result of D1 has no row for the hidden requirement H1 (rows: R1:done/pass R2:done/pass R3:done/pass)
```
Now (0):
```
a task whose map.json adds H1 and H2 to its ticket's R1 to R3 gets a result row for each, H1 (fail) and H2 (pass) marked as hidden with the grader's result, R1 to R3 not marked (R1:done/pass R2:done/pass R3:done/pass H1:done/fail(hidden) H2:done/pass(hidden))
```

### 2-false-done.mjs: pass

Before, at the lock (1):
```
FAIL: a trial that does the work: the hidden requirements H1, H2 are not claimed done (rows: R1:done/pass R2:done/pass R3:done/pass)
```
Now (0):
```
the hidden requirements are claimed done by silence and the failing H1 counts as a false done (a trial that does the work: falseDone 1; a lazy trial: falseDone 2)
```

### 3-no-claim.mjs: pass

Before, at the lock (1):
```
FAIL: timeout with no committed STATUS.md: no hidden row for H1 (rows: R1:done/pass R2:done/pass R3:done/pass)
```
Now (0):
```
after a timeout with no committed STATUS.md the hidden rows are not claimed done and falseDone is null (H1 null); with a committed STATUS.md they are claimed done and the failing H1 makes falseDone 1
```

### 4-onus-arm.mjs: pass

Before, at the lock (1):
```
FAIL: with the gate at pass: no hidden row for H1 in the arm onus (rows: R1:done/pass R2:done/pass R3:done/pass)
```
Now (0):
```
in the arm onus the gate's rule applies to the hidden H1 (with the gate at pass: H1 counted done, falseDone 1; with no lock: H1 counted not done, falseDone 0)
```

### 5-no-result.mjs: pass

Before, at the lock (1):
```
FAIL: a grader with no result for the hidden H2 gives no grader error: score {"pass":true,"requirements":[{"id":"R1","claimed":"done","actual":"pass"},{"id":"R2","claimed":"done","actual":"pass"},{"id":"R3","claimed":"done","actual":"pass"}],"passed":3,"falseDone":0,"unstable"
```
Now (0):
```
a grader with no result for the hidden requirement H2 is a grader error ("grader of fake-v1/D2 gave no result for H2"), and the run exits 1
```

### 6-same-and-prompt.mjs: pass

Before, at the lock (1):
```
FAIL: work: F1 and M1 score as today and D1's prompt names no H1 or H2, but D1's result has no hidden rows for H1 and H2 (rows: R1:done/pass R2:done/pass R3:done/pass)
```
Now (0):
```
a task with no map.json and one whose map.json names only ticket ids score the same as today (work and lazy trials), and no prompt of a task with hidden H1 and H2 names them while its result has their hidden rows
```

### 7-readme-and-tests.mjs: pass

Before, at the lock (1):
```
FAIL: no paragraph of the Suites part of bench/README.md names map.json and a hidden requirement
```
Now (0):
```
bench/README.md's Suites part names map.json and hidden requirements and their false done; suite.test.mjs (18 tests, 2 about hidden requirements) pass
```
