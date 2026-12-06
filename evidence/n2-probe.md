# Evidence: n2-probe

**pass** · 11 of 11 checks pass · head f092055 · plan b02740c · lock 3cd2469e097d
2026-12-06T12:37:51.331Z · onus 0.16.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Plan `docs/plans/assurance-layer.md`, revision 11, part C, item 3: `onus probe`.
- not verified: The forms are `onus probe <sprint>` and `onus probe --base <ref>` (each sprint that the diff from `<ref>` touches), with `--setup` as in `onus ci`. (Check 9 sees the setup run in the copy before the checks, with ONUS_ROOT; no check sees a setup that fails.)
- not verified: 3. The locked checks of the sprint run, quick ones first, up to the first one that fails. (Check 4 sees one quick and one slow check, by run time; no check sees checks added with `--add`.)
- not verified: The code is in `scripts/onus-probe.mjs`. (Check 10 sees that the probe goes away with no onus-probe.mjs; it cannot see that all the new code is in that file.)
- not verified: Each new rule has a test in `scripts/`. (Check 11 sees passing tests, with at least 3 tests of the probe in a file that imports onus-probe.mjs; it cannot map each rule to a test.)

## Request

> Plan `docs/plans/assurance-layer.md`, revision 11, part C, item 3: `onus probe`.
> 
> The forms are `onus probe <sprint>` and `onus probe --base <ref>` (each sprint that the diff from `<ref>` touches), with `--setup` as in `onus ci`. For a sprint that passes, in a copy of the head:
> 1. The work of the sprint is the diff from its plan commit (the commit that adds its `LOCK.json`) to the commit that first holds its evidence file, with no `acceptance/`, `evidence/` and `notes/`.
> 2. One file at a time goes back to the plan commit. A new file is removed.
> 3. The locked checks of the sprint run, quick ones first, up to the first one that fails.
> 4. The file comes back.
> 
> The report gives the count and the paths of the files that no check depends on. The probe runs no project tests. It changes no result and no file of the repository. Its exit is 0. The code is in `scripts/onus-probe.mjs`. Each new rule has a test in `scripts/`. `scripts/onus.mjs` stays at 360 lines at most.

## Project tests: pass

`npm test`

## Passed

### 1-reports-files.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1: exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
onus probe s1 names the 2 files that no check depends on (b.txt changed, extra.txt new), not a.txt, with exit 0
```

### 10-code-in-probe.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1 with scripts/onus-probe.mjs: exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
the probe comes from scripts/onus-probe.mjs (a report with it, none without it); scripts/onus.mjs has 358 lines
```

### 11-rule-tests.mjs: pass

Before, at the lock (1):
```
not met: 0 tests in onus-changed.test.mjs, onus-probe.test.mjs have names that say "probe"; wanted at least 3 (one for each rule)
```
Now (0):
```
the tests in scripts/ pass (11 files), with 8 tests of the probe in onus-changed.test.mjs, onus-probe-run.test.mjs, onus-probe.test.mjs
```

### 2-work-bounds.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1: exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
the probe takes the work from the plan commit to the first evidence commit, with no acceptance/, evidence/ and notes/: it names b.txt alone
```

### 3-new-file-removed.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1: exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
the probe removes a new file: new.txt, which a check needs, is not named; extra.txt is
```

### 4-quick-first.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1: exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
with a file back at the plan commit, the quick check ran first and failed, and the slow one did not run
```

### 5-no-project-tests.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1: exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
the probe ran no project tests (the test command ran 2 times before it, 0 times in it)
```

### 6-no-change.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1: exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
the probe left HEAD, refs, status, worktrees, the onus log and each file of the repository as they were; verify still passes
```

### 7-exit-zero.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1 on a sprint that passes: exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
onus probe gives exit 0 for a sprint that passes and for one that fails; it probes only the sprint that passes
```

### 8-base-form.mjs: pass

Before, at the lock (1):
```
not met: onus probe --base main gave exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
onus probe --base main probes s1 and s2 (one.txt, two.txt), and not s0 of main (y.txt), with exit 0
```

### 9-setup.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1 --setup: exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
the setup ran in the copy before the checks (1 copy), with ONUS_ROOT set to the repository
```
