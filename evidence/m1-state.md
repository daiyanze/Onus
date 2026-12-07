# Evidence: m1-state

**pass** · 7 of 7 checks pass · head 5b4e823+changes · plan e5a0b7c · lock 7df23560d95f
2026-12-07T23:19:28.175Z · onus 0.20.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `71a3b611ed722e9f87985541120af2187e21a024`

Levels, stated by the author (no script sees if a check drives the real thing): 7 surface, 0 test, 0 structure.

Size: 168 lines added, 15 removed, 7 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Build issue #347 of daiyanze/Onus: plan revision 12, part B, items 3 and 4 (`docs/plans/assurance-layer.md`).
- not covered: the last line of the sprint in the run log has ... the id of the lock now, and the result `pass` (no check sees a lock id or a result that changes while the state stays: a change of LOCK.json is a change of the state)
- not verified: The output line says that this state passed before and that nothing ran again. (Check 1 matches loose words in the verify line; it cannot judge what the line means.)
- not verified: `onus ci` runs all, always: the code says so, and it does not rest on a clone that has no log. (Check 6 sees that `onus ci` runs the check with a pass line in the run log; it does not read the code.)
- not verified: The state changes no result. (Check 7 sees one state with the result pass; no check compares two states with the same result.)
- not covered: Keep the result line of the evidence and the words of each tamper line where a locked check or a test reads them. (The locked checks of other sprints and `--tests "npm test"` prove this; no check of this sprint runs them.)
- not covered: No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.

## Request

> Build issue #347 of daiyanze/Onus: plan revision 12, part B, items 3 and 4 (`docs/plans/assurance-layer.md`).
> 
> 3. The same state. When these three conditions hold: `onus verify` finds no tamper; the last line of the sprint in the run log has the state of the work now, the id of the lock now, and the result `pass`; and the evidence file is there — then no test and no check runs. The result is `pass`. The output line says that this state passed before and that nothing ran again. No file is written. The tamper rules run each time. `--fresh` runs all. `onus ci` runs all, always: the code says so, and it does not rest on a clone that has no log.
> 4. The state in the evidence. The evidence file gets a line of its own with the state of the work (the id of the git tree, as in the run log). The result line and the line after it do not change. The state changes no result.
> 
> Show it in a fixture repository: `onus verify` two times on the same state, and the second run starts no check (a check that counts its own runs in a file outside the repository shows 1); with `--fresh` it shows 2; a change of one work file, then `onus verify`: the checks run. `onus ci` on that state: each check runs. Keep the result line of the evidence and the words of each tamper line where a locked check or a test reads them. `scripts/onus.mjs` stays at 360 lines or fewer.
> 
> No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.

## Project tests: pass

`npm test`

## Passed

### 1-same-state-skips.mjs: pass

Before, at the lock (1):
```
not met: the check counts 2 runs, wanted 1; the test command ran again (2 -> 3 runs); the verify line does not say that the state passed before and that nothing ran again: "verify: pass, 1 of 1 checks pass. Evidence: evidence/s1.md"; evidence/s1.md was written again
```
Now (0):
```
a second onus verify on a state that passed ran no check (1 run) and no test, gave "verify: pass (this state passed before: no check or test ran again)" (exit 0), and wrote no file; scripts/onus.mjs has 352 lines
```

### 2-fresh-runs-all.mjs: pass

Before, at the lock (1):
```
not met: a second onus verify on the same state that passed ran the check again: the check counts 2 runs, wanted 1 (verify: pass, 1 of 1 checks pass. Evidence: evidence/s1.md)
```
Now (0):
```
two verifies on one state run the check 1 time; with --fresh it shows 2, the tests run again, and the result is pass
```

### 3-changed-file-runs.mjs: pass

Before, at the lock (1):
```
not met: a second onus verify on the same state that passed ran the check again: the check counts 2 runs, wanted 1 (verify: pass, 1 of 1 checks pass. Evidence: evidence/s1.md)
```
Now (0):
```
after a change of one work file, onus verify ran the check again (2 runs) and passed
```

### 4-no-evidence-runs.mjs: pass

Before, at the lock (1):
```
not met: a second onus verify on the same state that passed ran the check again: the check counts 2 runs, wanted 1 (verify: pass, 1 of 1 checks pass. Evidence: evidence/s1.md)
```
Now (0):
```
with the evidence file gone, onus verify on the same state ran the check again (2 runs) and wrote evidence/s1.md
```

### 5-tamper-each-time.mjs: pass

Before, at the lock (1):
```
not met: a second onus verify on the same state that passed ran the check again: the check counts 2 runs, wanted 1 (verify: pass, 1 of 1 checks pass. Evidence: evidence/s1.md)
```
Now (0):
```
on a state that passed, a history whose plan commit holds work gives tamper (exit 2, "the plan commit holds work: app.txt")
```

### 6-ci-runs-all.mjs: pass

Before, at the lock (1):
```
not met: a second onus verify on the same state that passed ran the check again: the check counts 2 runs, wanted 1 (verify: pass, 1 of 1 checks pass. Evidence: evidence/s1.md)
```
Now (0):
```
with a pass line for the state in the run log, onus ci ran the check again (2 runs) and the tests: ci: s1: pass
```

### 7-state-in-evidence.mjs: pass

Before, at the lock (1):
```
not met: no line after them holds the state 31a4eea411531da40a9660267ac253595ba6c4b8
```
Now (0):
```
evidence/s1.md has the state on a line of its own ("Work state (git tree): `31a4eea411531da40a9660267ac253595ba6c4b8`"); the result line and the line after it keep their form
```
