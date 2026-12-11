# Evidence: quote-path

**pass** · 3 of 3 checks pass · head 0aa39af+changes · plan b0f4898 · lock 480adfe56865
2026-12-11T02:14:27.267Z · onus 0.23.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `7c3b701308e4b17e4ec94854a88c27035aaf063c`

Levels, stated by the author (no script sees if a check drives the real thing): 2 surface, 1 test, 0 structure.

Size: 180 lines added, 22 removed, 4 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Cause: git quotes non-ASCII paths in its name listings (core.quotePath), and the scripts read the quoted text as a path. (a cause, not a behaviour; the checks prove the behaviour, not the form of the fix)
- not covered: Fix: every place where the scripts of Onus (scripts/onus.mjs, scripts/onus-more.mjs, scripts/onus-probe.mjs) read file paths from git must get the real path, also for paths with spaces, quotes or non-ASCII characters, whatever the user's git config says. (checks 1 and 2 drive only the `test file deleted` rule of `onus verify`, with names holding non-ASCII characters, a space and double quotes; the other git reads are not driven: `the plan commit holds work`, `test mark added`, work before the plan commit, the changed-files and size reads of onus-more.mjs, `onus probe` in onus-probe.mjs, `onus status`; and only core.quotePath is varied, no other git setting)

Reported symptom, seen in a check before the work: `test file deleted`

## Request

> onus verify reports a false tamper on a repository whose test files have non-ASCII characters in their path. Example: Django has the test data file `tests/staticfiles_tests/apps/test/static/test/⊗.txt`. After `onus lock` and the plan commit, `onus verify <sprint>` says `test file deleted: tests/staticfiles_tests/apps/test/static/test/\342\212\227.txt` although the file is there and nobody touched it. Cause: git quotes non-ASCII paths in its name listings (core.quotePath), and the scripts read the quoted text as a path. Fix: every place where the scripts of Onus (scripts/onus.mjs, scripts/onus-more.mjs, scripts/onus-probe.mjs) read file paths from git must get the real path, also for paths with spaces, quotes or non-ASCII characters, whatever the user's git config says. Criteria: (1) a locked sprint in a repository with such a test file verifies `pass` when nothing changed; (2) when that file is really deleted after the plan commit, verify still reports `test file deleted` with the real path; (3) a test for this case is in the project's tests (scripts/*.test.mjs).

## Project tests: pass

`npm test`

## Passed

### 1-verify-pass.mjs: pass

Before, at the lock (1):
```
FAIL: nothing changed after the plan commit, and onus verify s1 gave exit 2: tamper: test file deleted: "tests/donn\303\251es/caf\303\251.test.mjs" | tamper: test file deleted: "tests/staticfiles_tests/apps/test/static/test/\342\212\227.txt"
```
Now (0):
```
In a repository with test files named ⊗.txt, with a space, with a double quote and in a non-ASCII folder, onus verify passes when nothing changed after the plan commit.
```

### 2-deleted-real-path.mjs: pass

Before, at the lock (1):
```
FAIL: after git rm of tests/staticfiles_tests/apps/test/static/test/⊗.txt, onus verify s1 does not say "tamper: test file deleted: tests/staticfiles_tests/apps/test/static/test/⊗.txt"; it says: tamper: test file deleted: "tests/donn\303\251es/caf\303\251.test.mjs" | tamper: test file deleted: "tests/staticfiles_tests/apps/test/static/test/\342\212\227.txt"
```
Now (0):
```
When tests/staticfiles_tests/apps/test/static/test/⊗.txt is deleted after the plan commit, onus verify reports tamper with "test file deleted:" and the real path, and nothing else; the same for a test file with double quotes in its name.
```

### 3-project-test.mjs: pass

Before, at the lock (1):
```
FAIL: with scripts/onus.mjs, scripts/onus-more.mjs, scripts/onus-probe.mjs put back to their text at HEAD (no lock yet), npm test still passes: no project test catches a git-quoted path
```
Now (0):
```
npm test passes on the working tree and fails (1 tests) with the scripts as they were before the fix: a project test catches a git-quoted test path.
```
