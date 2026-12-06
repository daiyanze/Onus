# Evidence: n1-result

**pass** · 10 of 10 checks pass · head 4a5bed2 · plan 22c68e3 · lock eb51842329fe
2026-12-06T08:38:10.337Z · onus 0.15.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: A lock made before this rule stays valid.
- not covered: A lock with no `testsAtLock` counts as one whose tests passed.
- not covered: `onus ci` and the plan proof do not change for this.

## Request

> Sprint N1, unit 2 (issue #301): a result of its own, and the tests at the lock.
> 
> Plan: `docs/plans/assurance-layer.md`, revision 11, part B, items 3 and 4. Faults A2 and A3 of part A.
> 
> 3. A result of its own. At `onus lock` and at `--add`, a check fails only when it ends by itself with an exit code that is not 0. These are refused, each with its reason: a timeout, a check that cannot start, a signal, and exit 0 with no output. A lock made before this rule stays valid.
> 4. Tests at the lock. With `--tests`, `onus lock` runs the command one time. It keeps the exit and the last lines in the lock (`testsAtLock`; the lock chain holds it fixed). If the command fails, the lock is made and one line warns: the tests fail before the work, and `onus verify` cannot pass until they pass. If the tests fail in `onus verify` and failed at the lock, the evidence says so. It also says if the output is the same. A lock with no `testsAtLock` counts as one whose tests passed.
> 
> The lead's choices:
> - A refused check makes no lock. At `--add`, a refused check is not counted in `dropped`. The message names the file and the reason (`timeout`, `cannot start`, `signal`, or `no output`).
> - The test command runs with the same timeout as the checks. `testsAtLock` is `{ "exit": <exit>, "output": "<last 20 lines>" }`.
> - The warning line starts with `warning:` and says that the tests fail before the work and that `onus verify` cannot pass until they pass.
> - In the evidence, under the failing project tests: one line that says the tests failed at the lock too, and if the output is the same or not.
> - `onus ci` and the plan proof do not change for this.
> 
> Test: in a fixture repository, `onus lock` refuses a check that ends by a timeout (`--timeout 1` and a check that sleeps), a check that is killed by a signal, and a check that ends with exit 0 and no output; each refusal names its reason, and no `LOCK.json` is made. `onus lock --tests "<command that fails>"`: the lock is made, `testsAtLock` holds the exit, and the warning line is printed. `onus verify` with those tests still failing: the evidence says that they failed at the lock too, and that the output is the same. A change of `testsAtLock` after the plan commit gives `tamper`.

## Project tests: pass

`npm test`

## Passed

### 1-refuse-timeout.mjs: pass

Before, at the lock (1):
```
not met: a check that ends by a timeout: wanted a refusal (exit not 0, a line with "1-slow.sh" and "timeout", no LOCK.json); got exit 0, LOCK.json made, output: locked: 1 checks, lock 79de4b836930. Commit acceptance/s1/ alone, before any work.
```
Now (0):
```
onus lock refuses a check that ends by a timeout: exit not 0, a line names the file and "timeout", no LOCK.json
```

### 10-tests-at-lock-tamper.mjs: pass

Before, at the lock (1):
```
not met: the lock has no testsAtLock to change
```
Now (0):
```
a change of testsAtLock after the plan commit gives tamper (exit 2, verify: tamper)
```

### 2-refuse-signal.mjs: pass

Before, at the lock (1):
```
not met: a check killed by a signal: wanted a refusal (exit not 0, a line with "1-killed.sh" and "signal", no LOCK.json); got exit 0, LOCK.json made, output: locked: 1 checks, lock 0fef85cdee01. Commit acceptance/s1/ alone, before any work.
```
Now (0):
```
onus lock refuses a check that is killed by a signal: exit not 0, a line names the file and "signal", no LOCK.json
```

### 3-refuse-no-output.mjs: pass

Before, at the lock (1):
```
not met: a check with exit 0 and no output: wanted a refusal (exit not 0, a line with "1-silent.sh" and "no output", no LOCK.json); got exit 0, LOCK.json made, output: locked: 1 checks, lock d8f86e528175. Commit acceptance/s1/ alone, before any work.
```
Now (0):
```
onus lock refuses a check that ends with exit 0 and no output: exit not 0, a line names the file and "no output", no LOCK.json
```

### 4-refuse-cannot-start.mjs: pass

Before, at the lock (1):
```
not met: a check that cannot start: wanted a refusal (exit not 0, a line with "1-start" and "cannot start", no LOCK.json); got exit 0, LOCK.json made, output: locked: 1 checks, lock 202fae1b5f53. Commit acceptance/s1/ alone, before any work.
```
Now (0):
```
onus lock refuses a check that cannot start: exit not 0, a line names the file and "cannot start", no LOCK.json
```

### 5-refuse-at-add.mjs: pass

Before, at the lock (1):
```
not met: wanted a refusal at --add (exit not 0, a line with "2-slow.sh" and "timeout", the lock not changed, dropped 0); got exit 0, added true, dropped 0, lock changed, output: locked: 2 checks, lock e0b59433aebb. Commit acceptance/s1/ alone, before any work.
```
Now (0):
```
onus lock --add refuses a check that ends by a timeout: exit not 0, a line names the file and "timeout", the lock is the same and dropped stays 0
```

### 6-tests-at-lock.mjs: pass

Before, at the lock (1):
```
not met: the test command ran 0 times at the lock, not 1
```
Now (0):
```
onus lock --tests with a failing command runs it one time, makes the lock with testsAtLock {exit 3, the last 20 lines}, and prints a warning: line that names onus verify
```

### 7-tests-timeout.mjs: pass

Before, at the lock (1):
```
not met: wanted testsAtLock with an exit that is not 0 after the timeout of 1 second; got undefined after 0.1 s
```
Now (0):
```
onus lock --timeout 1 --tests "sleep 20; ..." stops the tests at the timeout (1.1 s) and keeps a failing testsAtLock
```

### 8-evidence-same.mjs: pass

Before, at the lock (1):
```
not met: wanted verify not to pass and, under "Project tests: FAIL", a line that says the tests failed at the lock too with the same output; got exit 1, part: "Project tests: FAIL\n\n`echo broken; exit 1` (1)\n```\nbroken\n```\n\n"
```
Now (0):
```
onus verify with the tests failing as at the lock: the evidence says "The tests failed at the lock too (1); the output is the same."
```

### 9-evidence-not-same.mjs: pass

Before, at the lock (1):
```
not met: wanted verify not to pass and, under "Project tests: FAIL", a line that says the tests failed at the lock too with another output; got exit 1, part: "Project tests: FAIL\n\n`cat app.txt; exit 1` (1)\n```\nhello\n```\n\n"
```
Now (0):
```
onus verify with the tests failing with another output than at the lock: the evidence says "The tests failed at the lock too (1); the output is not the same."
```
