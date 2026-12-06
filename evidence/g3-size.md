# Evidence: g3-size

**pass** · 4 of 4 checks pass · head c2f5514 · plan c6044ba · lock ea97fb3b571a
2026-12-06T17:58:50.510Z · onus 0.17.0 · node v22.23.5 · runtime unknown · model unknown

Size: 93 lines added, 4 removed, 3 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Plan `docs/plans/assurance-layer.md`, revision 10, "Status, size and records", item 3.
- not verified: There is no limit: the line changes no result. (Check 2 sees one large change, 2459 lines added in 61 files, give pass; no check can try every size.)
- not verified: The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; (Check 3 sees the git call for the size in those files and not in onus.mjs; it cannot see that all the new code is there.)
- not verified: Each new rule has a test in `scripts/`. (Check 4 sees passing tests, with at least 2 tests named "size" in a file that imports onus-more.mjs or onus-probe.mjs; it cannot map each rule to a test.)

## Request

> Plan `docs/plans/assurance-layer.md`, revision 10, "Status, size and records", item 3.
> 
> `onus verify` writes one line in the evidence: the lines added, the lines removed and the files changed between the plan commit and the head. Files in `acceptance/` and `evidence/` are not counted. There is no limit: the line changes no result. The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; `scripts/onus.mjs` stays at 360 lines at most. Each new rule has a test in `scripts/`.

## Project tests: pass

`npm test`

## Passed

### 1-size-line.mjs: pass

Before, at the lock (1):
```
not met: after work A, the evidence has 0 lines that give 9 lines added, 5 removed, 2 files changed; wanted 1. Lines with a file count: []
```
Now (0):
```
onus verify writes one size line in the evidence, plan commit to head, acceptance/ and evidence/ not counted: Size: 17 lines added, 5 removed, 3 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)
```

### 2-no-limit.mjs: pass

Before, at the lock (1):
```
not met: the evidence has 0 lines that give 2459 lines added, 10 removed, 61 files changed; wanted 1. Lines with a file count: []
```
Now (0):
```
a change of 2459 lines added, 10 removed, 61 files gives pass and exit 0, with the size line: Size: 2459 lines added, 10 removed, 61 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)
```

### 3-code-place.mjs: pass

Before, at the lock (1):
```
not met: onus verify gave exit 0 and no size line of 9 added, 5 removed, 2 files
```
Now (0):
```
scripts/onus.mjs has 350 lines (at most 360), the size line is in the evidence, and git is asked for it in onus-more.mjs or onus-probe.mjs
```

### 4-rule-tests.mjs: pass

Before, at the lock (1):
```
not met: 0 tests in the files that import onus-more.mjs or onus-probe.mjs have names that say "size"; wanted at least 2 (one for each rule)
```
Now (0):
```
the tests in scripts/ pass (15 files), with 3 tests of the size line
```
