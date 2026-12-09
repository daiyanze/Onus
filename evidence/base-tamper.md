# Evidence: base-tamper

**pass** · 5 of 5 checks pass · head a789a72 · plan f3834f3 · lock d68269da4687
2026-12-09T13:09:54.641Z · onus 0.22.0 · node v26.7.0 · runtime unknown · model unknown

Work state (git tree): `a289b6a01c64656e512cc6248c2f3f976e40fc81`

Levels, stated by the author (no script sees if a check drives the real thing): 4 surface, 1 test, 0 structure.

Size: 88 lines added, 9 removed, 5 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: The owner, in chat (2026-12-09): fix the tamper rule of the gate after the merge of sprint M2 ("好，合并后修"). Base branch: main. (Context. Check 5 takes as its base the parent of the commit that first adds acceptance/base-tamper/LOCK.json, else HEAD.)
- not verified: Found on PR #388: `onus ci` gave `tamper` for each of the 5 M2 sprints, with `test file deleted: bench/...` (8 files). Sprint `bench-cut` on `main` deleted those files; they came into `sprint/M2` with a merge of `main`, after each M2 plan commit. No M2 commit deleted them. (Checks 1 and 2 copy this case in a fixture repository with one test file and two sprints, not PR #388 itself.)
- not verified: It came from the base branch when the base ref (`--base` of `onus ci`, or `--base` of `onus verify`) has the same content for that file as the head (for a deleted file: the base does not have it either), and the plan commit does not. (Checks 1 to 4 see a deletion and a test mark that the base has, and a deletion and a test mark that it does not; no check sees a test file that the base changed in another way than the head.)
- not verified: Without a base, the rule is as before. (Check 4 sees `onus verify` with no base still say tamper for the merged deletion and test mark; that is true now, so this part cannot fail before the work.)
- not verified: A test file that the sprint's own work deleted, while the base still has it, stays tamper. (Check 3 holds it; it is true now, and check 3 fails now only on its other part.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 5 sees at least 2 new passing tests with a merge, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines. No new skill, no new dependency. (Check 5 holds these as limits; they are true now, so they cannot make a check fail before the work.)

## Request

> The owner, in chat (2026-12-09): fix the tamper rule of the gate after the merge of sprint M2 ("好，合并后修"). Base branch: main.
> 
> Found on PR #388: `onus ci` gave `tamper` for each of the 5 M2 sprints, with `test file deleted: bench/...` (8 files). Sprint `bench-cut` on `main` deleted those files; they came into `sprint/M2` with a merge of `main`, after each M2 plan commit. No M2 commit deleted them.
> 
> The rule: a test file deleted since the plan commit, or a test mark added since the plan commit, is not tamper when the change came from the base branch. It came from the base branch when the base ref (`--base` of `onus ci`, or `--base` of `onus verify`) has the same content for that file as the head (for a deleted file: the base does not have it either), and the plan commit does not. `onus ci` uses its base for this rule for each sprint of the pull request, not only when the pull request touches one sprint. Without a base, the rule is as before. A test file that the sprint's own work deleted, while the base still has it, stays tamper.
> 
> Also:
> - No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines. No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-from-base.mjs: pass

Before, at the lock (1):
```
not met: the base deleted tests/old.test.mjs and added a test mark to tests/y.test.mjs, and s1 merged the base: onus ci must not say tamper; ci: s1: tamper |   tamper: test file deleted: tests/old.test.mjs |   tamper: test mark added: tests/y.test.mjs (.skip) | ci: tamper, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci --base main, one sprint, the base's deletion of tests/old.test.mjs and test mark in tests/y.test.mjs merged after the plan commit: exit 0, "ci: pass", no tamper line
```

### 2-two-sprints.mjs: pass

Before, at the lock (1):
```
not met: two sprints, and the base's deletion of tests/old.test.mjs and test mark in tests/y.test.mjs merged after both plan commits: onus ci must not say tamper; ci: s1: tamper |   tamper: test file deleted: tests/old.test.mjs |   tamper: test mark added: tests/y.test.mjs (.skip) | ci: s2: tamper |   tamper: test file deleted: tests/old.test.mjs |   tamper: test mark added: tests/y.test.mjs (.skip) | ci: tamper, 2 sprints in this pull request: s1, s2
```
Now (0):
```
onus ci --base main, two sprints, the base's change merged after both plan commits: "ci: s1: pass", "ci: s2: pass", "ci: pass", exit 0, no tamper line
```

### 3-own-work.mjs: pass

Before, at the lock (1):
```
not met: tests/old.test.mjs and tests/y.test.mjs came from the base, but onus ci names them as tamper:   tamper: test file deleted: tests/old.test.mjs |   tamper: test mark added: tests/y.test.mjs (.skip)
```
Now (0):
```
onus ci --base main: s1 tamper, "tamper: test file deleted: tests/x.test.mjs", "tamper: test mark added: tests/z.test.mjs (.skip)"; no tamper line for tests/old.test.mjs or tests/y.test.mjs (from the base)
```

### 4-verify-base.mjs: pass

Before, at the lock (1):
```
not met: onus verify s1 --base main: the base has the same content as the head for tests/old.test.mjs and tests/y.test.mjs, so no tamper; verify: tamper, 0 of 0 checks pass. Evidence: evidence/s1.md | tamper: test file deleted: tests/old.test.mjs | tamper: test mark added: tests/y.test.mjs (.skip)
```
Now (0):
```
onus verify s1: no base, tamper on tests/old.test.mjs and tests/y.test.mjs as before; --base main, exit 0, "verify: pass", no tamper line
```

### 5-tests-limits.mjs: pass

Before, at the lock (1):
```
not met: no test file under scripts/ differs from HEAD
```
Now (0):
```
scripts/onus-base.test.mjs: 5 tests (base 3), all pass; scripts/onus.mjs 351 lines; no new skill, no new dependency
```
