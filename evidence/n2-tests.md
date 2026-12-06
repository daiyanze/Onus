# Evidence: n2-tests

**pass** · 7 of 7 checks pass · head f137f77 · plan e83b66c · lock ecf49c663c84
2026-12-06T11:54:31.893Z · onus 0.16.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Plan `docs/plans/assurance-layer.md`, revision 11, part C, item 2: changed tests.
- not verified: `onus ci` does these steps for a sprint that passes, whose lock has a test command, and whose tests passed at the lock (a lock with no `testsAtLock` counts as one whose tests passed). (Check 4 sees a lock with no `testsAtLock`, tests that failed at the lock and no test command; no check sees a sprint that fails.)
- not verified: 1. Make a copy of the head, with the plan commit's version of each such file. If the test command passes, stop: nothing to say. (Checks 1 to 3 see the steps after it; no check sees a pull request where this step stops the steps.)
- not covered: The rule of the marks (`skip`, `only`, `todo`) and the rule of the deleted test file stay. (The checks of a3-marks and a5-removes prove these rules; no check of this sprint does.)
- not verified: The code is in `scripts/onus-probe.mjs`. (Check 6 sees that the steps go away with no onus-probe.mjs; it cannot see that all the new code is in that file.)
- not verified: Each new rule has a test in `scripts/`. (Check 7 sees passing tests, in a file that imports onus-probe.mjs, whose names point to the three rules; it cannot map each rule to a test.)

## Request

> Plan `docs/plans/assurance-layer.md`, revision 11, part C, item 2: changed tests.
> 
> A test file that was in the plan commit and is different at the head is a new check: it must fail before the work. `onus ci` does these steps for a sprint that passes, whose lock has a test command, and whose tests passed at the lock (a lock with no `testsAtLock` counts as one whose tests passed):
> 1. Make a copy of the head, with the plan commit's version of each such file. If the test command passes, stop: nothing to say.
> 2. Else, for each file by itself, put its old version in the copy of the head. If the test command passes, there is nothing to say for this file.
> 3. Else, put its new version in the copy of the plan commit. If the test command passes there, the result is tamper: "the test passes before and after the work: <file>".
> 4. Else, write one line, with no change of the result: "test expectation changed: <file>".
> 5. For a file of step 4: put its old version, with only the hunks that change or remove old lines, in the copy of the plan commit. A hunk that only adds lines is not used. If the test command passes there, the line of step 4 gets the words "only added lines tell the old code from the new code".
> 
> The rule of the marks (`skip`, `only`, `todo`) and the rule of the deleted test file stay. Each copy gets the command of `--setup`, when it is given. In a fixture repository: code that the work breaks, with its old assertion made weak (`assert.ok(true)`): tamper. The same, with a new test added in the same file: the line has the words "only added lines tell the old code from the new code". The code is in `scripts/onus-probe.mjs`. Each new rule has a test in `scripts/`. `scripts/onus.mjs` stays at 360 lines at most.

## Project tests: pass

`npm test`

## Passed

### 1-weak-assert-tamper.mjs: pass

Before, at the lock (1):
```
not met: onus ci on work that breaks add and makes its assertion weak: wanted exit 2 and a last line "ci: tamper...", got exit 0 and "ci: pass, 1 sprint in this pull request: s1"
ci: s1: pass
ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
a weakened assertion over broken code gives onus ci tamper (exit 2): "tamper: the test passes before and after the work: lib.test.mjs"
```

### 2-added-test-words.mjs: pass

Before, at the lock (1):
```
not met: no line "test expectation changed: lib.test.mjs" in:
ci: s1: pass
ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
with a new test added beside the weakened assertion, onus ci stays pass and says: "test expectation changed: lib.test.mjs (only added lines tell the old code from the new code)"
```

### 3-changed-expectation.mjs: pass

Before, at the lock (1):
```
not met: no line "test expectation changed: lib.test.mjs" in:
ci: s1: pass
ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci stays pass, says "test expectation changed: lib.test.mjs", and says nothing of a test file whose old version passes at the head
```

### 4-only-when.mjs: pass

Before, at the lock (1):
```
not met: a lock with no testsAtLock: wanted exit 2 and a last line "ci: tamper...", got exit 0 and "ci: pass, 1 sprint in this pull request: s1"
ci: s1: pass
ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
the steps run for a lock with a test command whose tests passed at the lock (no testsAtLock: tamper), and not when the tests failed at the lock or there is no test command (pass)
```

### 5-setup-each-copy.mjs: pass

Before, at the lock (1):
```
not met: onus ci --setup on work that breaks add and makes its assertion weak: wanted exit 2 and a last line "ci: tamper...", got exit 0 and "ci: pass, 1 sprint in this pull request: s1"
ci: s1: pass
ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci ran the setup before the tests in each of the 2 copies where it ran the test command, and gave tamper
```

### 6-code-in-probe.mjs: pass

Before, at the lock (1):
```
not met: onus ci with scripts/onus-probe.mjs: wanted exit 2 and a last line "ci: tamper...", got exit 0 and "ci: pass, 1 sprint in this pull request: s1"
ci: s1: pass
ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
the steps come from scripts/onus-probe.mjs (tamper with it, pass without it); scripts/onus.mjs has 358 lines
```

### 7-rule-tests.mjs: pass

Before, at the lock (1):
```
not met: no test in onus-probe.test.mjs for: tamper (passes before and after); changed expectation; added lines
```
Now (0):
```
the tests in scripts/ pass (10 files), with tests of the changed test files in onus-changed.test.mjs, onus-probe.test.mjs
```
