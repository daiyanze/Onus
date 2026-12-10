# Evidence: real-copy

**pass** · 6 of 6 checks pass · head bac68db · plan ff121dd · lock 1eb2088e0967
2026-12-10T07:16:22.906Z · onus 0.22.0 · node v26.7.0 · runtime unknown · model unknown

Work state (git tree): `542f2c212d91290e6c8907e277aa287a4eb3284c`

Levels, stated by the author (no script sees if a check drives the real thing): 4 surface, 1 test, 1 structure.

Size: 80 lines added, 9 removed, 4 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: `npm test` pass. (No check runs the whole test command; `onus verify --tests` runs it.)
- not verified: Each place where the core names a copy that it made under the temp folder (`onus ci --setup`, `onus probe`) gives the real path. (Checks 1, 2 and 3 see the three copies that a failing setup names: the plan commit and the head in `onus ci`, the head in `onus probe`. `onus examine` uses the same probe; a place that names a copy only on some other path is not seen.)
- not verified: The new rule has a test in `scripts/`. (Check 5 sees that a changed test in `scripts/` fails when the core files are put back as at the base; it cannot see that the test is about this rule and no other change.)

## Request

> Issue #404: n2-setup/3 fails on macOS: /var against /private/var. Base branch: main.
> 
> The owner chose (chat, 2026-12-10): change the core. `onus ci` names the copy of the plan commit by its real path (`realpathSync`), so that a line that names the copy gives the same path as `pwd` in that copy. On macOS `/var` is a link to `/private/var`; the copy is made under `os.tmpdir()`, which gives `/var/...`. The locked check `acceptance/n2-setup/3-setup-fails.mjs` stays as it is and then passes on macOS.
> 
> Also:
> - Each place where the core names a copy that it made under the temp folder (`onus ci --setup`, `onus probe`) gives the real path.
> - The new rule has a test in `scripts/`. No check runs the whole test command. `npm run check` and `npm test` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-ci-setup-copy.mjs: pass

Before, at the lock (1):
```
not met: onus ci --setup, with the temp folder of the machine (/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T): pwd in the copy gave /private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-plan-YNqOQT, and no line of the output names that path; the output: FAIL the setup failed in the copy /var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-plan-YNqOQT (exit 3)
```
Now (0):
```
onus ci --setup names the copy of the plan commit by the path pwd gives there, with the machine's temp folder and with a linked TMPDIR ("FAIL the setup failed in the copy /private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-plan-j6dGeJ (exit 3)")
```

### 2-ci-setup-test-copy.mjs: pass

Before, at the lock (1):
```
not met: onus ci --setup in the copy of the head, with the temp folder of the machine (/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T): pwd in the copy gave /private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-tests-DjFeqE/head, and no line of the output names that path; the output: FAIL the setup failed in the copy /var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-tests-DjFeqE/head (exit 3)
```
Now (0):
```
onus ci --setup names the copy of the head (where changed tests run) by the path pwd gives there, with the machine's temp folder and with a linked TMPDIR ("FAIL the setup failed in the copy /private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-tests-qAhCA3/head (exit 3)")
```

### 3-probe-setup-copy.mjs: pass

Before, at the lock (1):
```
not met: onus probe --setup, with the temp folder of the machine (/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T): pwd in the copy gave /private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-probe-TyrlAl/head, and no line of the output names that path; the output: probe: s1: skipped: the setup failed in the copy /var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-probe-TyrlAl/head (exit 3)
```
Now (0):
```
onus probe --setup names its copy of the head by the path pwd gives there, with the machine's temp folder and with a linked TMPDIR ("probe: s1: skipped: the setup failed in the copy /private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-probe-t6c6u0/head (exit 3)")
```

### 4-n2-setup-passes.mjs: pass

Before, at the lock (1):
```
not met: node acceptance/n2-setup/3-setup-fails.mjs gave exit 1: not met: no line names the copy /private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-plan-mBV7gM; output: ci: s1: fail
```
Now (0):
```
acceptance/n2-setup/3-setup-fails.mjs is unchanged and passes (exit 0): a setup that fails gives ci: s1: fail (exit 1) and the line "FAIL the setup failed in the copy /private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-plan-GTAgEb (exit 3)" names the copy
```

### 5-test-catches-rule.mjs: pass

Before, at the lock (1):
```
not met: the work adds or changes no test file in scripts/
```
Now (0):
```
the tests scripts/onus-changed.test.mjs, scripts/onus-probe.test.mjs pass, and 3 of them fail when scripts/onus-more.mjs, scripts/onus-probe.mjs are put back as at the base: a test in scripts/ holds the rule
```

### 6-core-within-limits.mjs: pass

Before, at the lock (1):
```
not met: the work changes no core script (scripts/onus*.mjs that is not a test)
```
Now (0):
```
the work changes the core (scripts/onus-more.mjs, scripts/onus-probe.mjs), scripts/onus.mjs has 351 lines (360 at most), no new dependency, no new skill, and npm run check passes
```
