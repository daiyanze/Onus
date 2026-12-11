# Evidence: m1-refusal

**pass** · 4 of 4 checks pass · head d4534ad+changes · plan 45f2481 · lock 39c850827b8b
2026-12-08T00:07:15.225Z · onus 0.20.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `e89d5b49a05035ebe969fabd1dba0c2e6c0e5191`

Levels, stated by the author (no script sees if a check drives the real thing): 4 surface, 0 test, 0 structure.

Size: 439 lines added, 43 removed, 12 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Build issue #349 of daiyanze/Onus: plan revision 12, part B, item 7 (`docs/plans/assurance-layer.md`). (No check reads the plan or the issue; the checks prove the behaviour of item 7.)
- not covered: In the plan proof of `onus ci`, a check whose run `refusal` names (a timeout, a check that cannot start, a signal, exit 0 with no output) proves nothing. (Part "a check that cannot start": no fixture check fails to start at the plan commit and has an exit code at the lock; checks 1 to 3 see a timeout, a signal and exit 0 with no output.)
- not verified: In `onus probe`, a unit depends on a check only when a check ends by itself with an exit code that is not 0. (Check 4 sees a timeout and an exit 1 only; no probe check sees a signal, a check that cannot start or exit 0 with no output.)
- not covered: No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it. (A rule for the checks, not for the work; no check runs `npm test`.)

## Request

> Build issue #349 of daiyanze/Onus: plan revision 12, part B, item 7 (`docs/plans/assurance-layer.md`).
> 
> 7. Not a failure. In the plan proof of `onus ci`, a check whose run `refusal` names (a timeout, a check that cannot start, a signal, exit 0 with no output) proves nothing. The sprint is `fail`, with a line that names the check and the reason. It is not tamper and it is not a proof. This holds for a kept check too. In `onus probe`, a unit depends on a check only when a check ends by itself with an exit code that is not 0. A unit with no such check, and with a run that `refusal` names, is listed apart: "not known", with the check and the reason. A check that fails because the unit took away a file that it imports still counts as a check that depends: no script can tell the two apart.
> 
> Show it in a fixture repository: a check that ends by a timeout in the copy of the plan commit: `onus ci` gives `fail` with the check and the reason, and no tamper line. `onus probe` with a unit whose only check ends by a timeout: the unit is under "not known", and not under the files that a check depends on. `scripts/onus.mjs` stays at 360 lines or fewer.
> 
> No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.

## Project tests: pass

`npm test`

## Passed

### 1-ci-timeout.mjs: pass

Before, at the lock (1):
```
not met: onus ci: no line "ci: s1: fail" (exit 0)
ci: s1: pass
ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci: a check that ends by a timeout in the copy of the plan commit gives "ci: s1: fail" (exit 1), a line with the check and "timeout", no tamper line; scripts/onus.mjs has 352 lines
```

### 2-ci-kept-timeout.mjs: pass

Before, at the lock (1):
```
not met: onus ci with a kept check: no line "ci: s1: fail" (exit 2)
ci: s1: tamper
  tamper: a kept check fails at the plan commit: 1-kept.sh
ci: tamper, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci: a kept check that ends by a timeout in the copy of the plan commit gives "ci: s1: fail" (exit 1), a line with the check and "timeout", no tamper line
```

### 3-ci-signal-silent.mjs: pass

Before, at the lock (1):
```
not met: onus ci: no line "ci: s1: fail" (exit 0)
ci: s1: pass
ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci: a check that ends by a signal and a check with exit 0 and no output in the copy of the plan commit give "ci: s1: fail" (exit 1), a line for each with its reason, no tamper line
```

### 4-probe-not-known.mjs: pass

Before, at the lock (1):
```
not met: onus probe: no part "not known"
probe: s1: 1 of 3 files of the work have no check that depends on them (1.1 s)
  b.txt
```
Now (0):
```
onus probe: a.txt, whose only check ends by a timeout, is under "not known" with 1-slow.sh and the timeout, not in the free list; lib.mjs (a check imports it) is in neither; b.txt is free
```
