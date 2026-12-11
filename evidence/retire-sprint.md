# Evidence: retire-sprint

**pass** · 3 of 3 checks pass · head a508acd · plan 5f91970 · lock 774c67cc0235
2026-12-11T12:36:20.395Z · onus 0.23.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `ac5829b0676fb3f98ccc8899144c6147b1bf4456`

Levels, stated by the author (no script sees if a check drives the real thing): 2 surface, 0 test, 1 structure.

Size: 37 lines added, 7 removed, 5 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: `docs/reference.md` and `acceptance/RETIRED.md` state the form of the line. (Check 3 sees the form in the text; it cannot see that the sentence is right.)
- not covered: A line for one check file works as before. (The tests of `scripts/onus-retired.test.mjs` hold it.)

## Request

> Plan `docs/plans/core-split.md`, "Sequence", step 4: one line of `acceptance/RETIRED.md` may retire a whole sprint. A line `- acceptance/<sprint>/: <reason>` retires each locked check of that sprint: `onus ci` runs none of them, at no step, and names each as retired; the CI step "Each locked check of each sprint still passes" of `.github/workflows/check.yml` skips each check file of that sprint and says so. A line for one check file works as before. A line with no colon after the path, or a line of another sprint whose name starts with the same letters, retires nothing of the sprint. `docs/reference.md` and `acceptance/RETIRED.md` state the form of the line.

## Project tests: pass

`npm test`

## Passed

### 1-ci-sprint-line.mjs: pass

Before, at the lock (1):
```
not met: with the line "- acceptance/s1/: ...", onus ci: exit 1: ci: s1: fail
  FAIL 1-hello.sh
  FAIL 2-keep.sh
ci: fail, 1 sprint in this pull request: s1
```
Now (0):
```
With the line "- acceptance/s1/: <reason>" in RETIRED.md, onus ci runs no check of s1 and names each as retired.
```

### 2-check-yml-loop.mjs: pass

Before, at the lock (1):
```
not met: with "- acceptance/s1/: ..." in RETIRED.md the step still fails (exit 1): FAIL acceptance/s1/1-x.mjs
x fails
```
Now (0):
```
The CI step skips each check file of a sprint on a line "- acceptance/<sprint>/: <reason>", and runs the others.
```

### 3-docs.mjs: pass

Before, at the lock (1):
```
not met: docs/reference.md does not state the line `- acceptance/<sprint>/:`
```
Now (0):
```
docs/reference.md and acceptance/RETIRED.md state the line `- acceptance/<sprint>/:` that retires a sprint.
```
