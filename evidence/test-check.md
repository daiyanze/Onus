# Evidence: test-check

**pass** · 6 of 6 checks pass · head 6b59821 · plan b5290ff · lock 8f142ca38bea
2026-12-11T15:17:49.451Z · onus 0.24.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `45da4eaf17fe62d9d57387d6f64c3cc79a1f2df5`

Levels, stated by the author (no script sees if a check drives the real thing): 5 surface, 0 test, 1 structure.

Size: 315 lines added, 19 removed, 6 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: `onus lock <sprint>` (and `--add`, and the replacement of `--void --replace`) records the content hash of each named file in the lock; a lock of before this rule stays valid. (Checks 2, 4 and 5 see the hash only by its effect, a tamper line; no check uses `--add`, and no check reads an old lock. The tests of `scripts/` hold `--add` and the old lock.)
- not covered: The plan commit may hold the named test files beside `acceptance/<sprint>/`: `onus verify` and `onus ci` do not call a named test file work before the plan commit, or tamper, only because it is new in or before the plan commit. (Check 1 holds a named file that is new in the plan commit. No check holds one that is new in a commit before it; a test of `scripts/` does.)
- not covered: The check must still fail in a clean copy of the plan commit. (An existing rule; the checks of `a2-plan-proof` hold it.)
- not covered: A check with no `test:` line behaves as before. (The tests of `scripts/` and each locked check of this repository hold it.)
- not verified: `skills/onus/SKILL.md`, `skills/lead/SKILL.md` and `docs/reference.md` state the `// test: <path>` line and what it does. (Check 6 sees the form in the text; it cannot see that the sentences are right.)

## Request

> A project's own test file can be the acceptance check, so that the same assertion is not written two times (as a test, and as a check). In its first 5 lines a check can state one or more lines `// test: <path>` (`#` in `.sh` and `.py`): a file of the repository, relative to its root, that the check runs (for example the check runs `node --test test/login.test.mjs`). `onus lock <sprint>` (and `--add`, and the replacement of `--void --replace`) records the content hash of each named file in the lock; a lock of before this rule stays valid. `onus lock` refuses, writes no lock and names the path when a named file does not exist, is not in the repository (an absolute path, or a path with `..` that leaves it), or is in `acceptance/`. `onus verify <sprint>` says tamper (exit 2, with a `tamper:` line that names the file) when the content of a named file is not the content of the lock, or the file is gone; `onus ci` says tamper for the same case. The plan commit may hold the named test files beside `acceptance/<sprint>/`: `onus verify` and `onus ci` do not call a named test file work before the plan commit, or tamper, only because it is new in or before the plan commit. The check must still fail in a clean copy of the plan commit. A check that is voided (`--void`) releases its named files, unless another live check of the sprint names the same file. A check with no `test:` line behaves as before. `skills/onus/SKILL.md`, `skills/lead/SKILL.md` and `docs/reference.md` state the `// test: <path>` line and what it does.

## Project tests: pass

`npm test`

## Passed

### 1-flow.mjs: pass

Before, at the lock (1):
```
not met: with two checks that state `test: test/app.test.mjs` and the test file in the plan commit, onus verify s1 ended with exit 2: verify: tamper, 0 of 0 checks pass. Evidence: evidence/s1.md | tamper: the plan commit holds work: test/app.test.mjs
```
Now (0):
```
A check states `test: <path>`: the plan commit holds the test file, and onus lock, onus verify and onus ci take it.
```

### 2-tamper.mjs: pass

Before, at the lock (1):
```
not met: before the test file changes, onus verify s1 ended with exit 2: verify: tamper, 0 of 0 checks pass. Evidence: evidence/s1.md | tamper: the plan commit holds work: test/app.test.mjs
```
Now (0):
```
A change to a named test file after the lock, or its removal, is tamper in onus verify (exit 2) and in onus ci; the line names the file.
```

### 3-refuse.mjs: pass

Before, at the lock (1):
```
not met: onus lock wrote a lock for a check that names a file that is not there (test/none.test.mjs)
```
Now (0):
```
onus lock refuses a named test file that is not there, is not in the repository, or is in acceptance/; it names the path and writes no lock.
```

### 4-void.mjs: pass

Before, at the lock (1):
```
not met: with the named test file changed after its one check is voided, onus verify s1 ended with exit 2: verify: tamper, 0 of 0 checks pass. Evidence: evidence/s1.md | tamper: the plan commit holds work: test/app.test.mjs
```
Now (0):
```
A voided check releases its named test file; a file that another live check names stays held, and a change to it is tamper.
```

### 5-replace.mjs: pass

Before, at the lock (1):
```
not met: with a replacement that names the same test file, with corrected content, onus verify s1 ended with exit 2: verify: tamper, 0 of 0 checks pass. Evidence: evidence/s1.md | tamper: the plan commit holds work: test/app.test.mjs
```
Now (0):
```
A replacement of a voided check names the same test file with corrected content: the lock holds the new content, and a later change is tamper.
```

### 6-docs.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/SKILL.md does not state `// test: <path>`
```
Now (0):
```
skills/onus/SKILL.md, skills/lead/SKILL.md and docs/reference.md state `// test: <path>`.
```
