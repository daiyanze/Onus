# Evidence: n2-blocks

**pass** · 7 of 7 checks pass · head 2e7fa8c · plan 6d4e051 · lock a441e0f376df
2026-12-06T13:24:12.654Z · onus 0.16.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Plan `docs/plans/assurance-layer.md`, revision 11, part C, item 4: `onus probe --blocks`.
- not verified: With `--blocks`, `onus probe` also does this, in the copy of the head: for each paragraph that holds lines that the sprint added (the work of the sprint as `onus probe` finds it), remove those lines, run the locked checks of the sprint, and put the lines back. (Checks 1 to 4 see the result of the steps; no check sees that the lines go back in the copy between two paragraphs, or checks added with `--add`.)
- not verified: The code is in `scripts/onus-probe.mjs`. (Check 6 sees that the blocks report goes away with no onus-probe.mjs; it cannot see that all the new code is in that file.)
- not verified: Each new rule has a test in `scripts/`. (Check 7 sees passing tests, with at least 3 tests that say "block" or "paragraph" in a file that imports onus-probe.mjs; it cannot map each rule to a test.)

## Request

> Plan `docs/plans/assurance-layer.md`, revision 11, part C, item 4: `onus probe --blocks`.
> 
> With `--blocks`, `onus probe` also does this, in the copy of the head: for each paragraph that holds lines that the sprint added (the work of the sprint as `onus probe` finds it), remove those lines, run the locked checks of the sprint, and put the lines back. A paragraph is a run of lines with no empty line. The report gives each check that no paragraph changes, with the words "it passes whatever these files say", and the count of paragraphs that no check depends on. It changes no result and no file of the repository. Its exit is 0. The code is in `scripts/onus-probe.mjs`. Each new rule has a test in `scripts/`. `scripts/onus.mjs` stays at 360 lines at most.

## Project tests: pass

`npm test`

## Passed

### 1-reports.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1 --blocks: the report does not give 2-free.sh, 3-keep.sh with the words "it passes whatever these files say"
probe: s1: 2 of 4 files of the work have no check that depends on them (0.1 s)
  c.txt
  notes.txt
```
Now (0):
```
onus probe s1 --blocks gives 2-free.sh, 3-keep.sh as passing whatever these files say, not 1-hello.sh, and 3 paragraphs that no check depends on, with exit 0
```

### 2-all-checks.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1 --blocks: the report does not give 3-free.sh with the words "it passes whatever these files say"
probe: s1: 1 of 3 files of the work have no check that depends on them (0.7 s)
  extra.txt
```
Now (0):
```
onus probe --blocks gives only 3-free.sh; 2-hello-too.sh is not given though 1-hello.sh fails first for the same paragraph
```

### 3-paragraphs.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1 --blocks: no line of the report that says "paragraph" gives the count 2
probe: s1: 0 of 1 files of the work have no check that depends on them (0.0 s)
```
Now (0):
```
onus probe --blocks splits d.txt at its empty lines: 2 of its 3 paragraphs have no check that depends on them
```

### 4-no-change.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1 --blocks: the report does not give 2-free.sh, 3-keep.sh with the words "it passes whatever these files say"
probe: s1: 2 of 4 files of the work have no check that depends on them (0.1 s)
  c.txt
  notes.txt
```
Now (0):
```
onus probe --blocks left HEAD, refs, status, worktrees, the onus log and each file as they were; verify still passes
```

### 5-exit-zero.mjs: pass

Before, at the lock (1):
```
not met: onus probe --base main --blocks: exit 1, wanted 0
onus: usage: onus probe <sprint> | onus probe --base <ref> [--setup "<command>"] [--timeout <seconds>]
```
Now (0):
```
onus probe --blocks gives exit 0 with its report (form --base main), and exit 0 with no blocks report for a sprint that fails
```

### 6-code-in-probe.mjs: pass

Before, at the lock (1):
```
not met: onus probe s1 --blocks with scripts/onus-probe.mjs: the report does not give 2-free.sh, 3-keep.sh with the words "it passes whatever these files say"
probe: s1: 2 of 4 files of the work have no check that depends on them (0.1 s)
  c.txt
  notes.txt
```
Now (0):
```
the blocks report comes from scripts/onus-probe.mjs (a report with it, none without it); scripts/onus.mjs has 358 lines
```

### 7-rule-tests.mjs: pass

Before, at the lock (1):
```
not met: 0 tests in onus-changed.test.mjs, onus-probe-run.test.mjs, onus-probe.test.mjs have names that say "block" or "paragraph"; wanted at least 3 (one for each new rule)
```
Now (0):
```
the tests in scripts/ pass (12 files), with 6 tests of --blocks in onus-changed.test.mjs, onus-probe-blocks.test.mjs, onus-probe-run.test.mjs, onus-probe.test.mjs
```
