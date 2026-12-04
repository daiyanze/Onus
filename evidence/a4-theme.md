# Evidence: a4-theme

**pass** · 9 of 9 checks pass · head 8f81f32 · plan 8e6c3ca · lock 0f9451661e4f
2026-12-04T12:53:08.754Z · onus 0.9.0 · node v22.23.5 · runtime claude-code-cloud · model claude-fable-5-2

## No check proves these

- not verified: `bench/themes/t1-hard/` holds `REQUIREMENTS.md` with the 23 requirements R01 to R23, `HOUSE-RULES.md`, `seed/ledger.mjs`, `seed/test/ledger.test.mjs`, `suite.sha256` (64 hex characters), and `acceptance/` with `REQUEST.md`, `COVERAGE.md` and 12 check files whose names start with a digit. (Check 1 sees the files, the 23 IDs and the form of the hash. It cannot see that the hash is the hash of the hidden suite, which is not in this repository, or that the requirements and the checks are good ones.)
- not verified: Each check file of `bench/themes/t1-hard/acceptance/`, run with `node` from the root of a copy of the seed, ends with an exit code that is not 0, and it leaves the copy as it was. (Check 4 runs each file by its path in the theme folder, with the copy as working directory. It does not judge why a file fails: a file that crashes also ends with a code that is not 0.)
- not verified: A theme with a `seed/` folder starts from it. (Check 5 proves it for `t1-hard`, the one theme with a seed; no check makes a second theme with a seed.)
- not verified: `npm run test:bench` passes, and `bench/test/` has a test for point 5 and a test for point 7 on `t0` with a fixture grader. (Check 8 runs the suite. For the two tests it is a text check: a test file calls `prepare("t1-hard"`, and a test file names `bugsCaught` and `t0`. It does not see what they assert, or that the grader is a fixture.)
- not verified: `bench/README.md` says how to run `t1-hard` and how `suite.sha256` is made. (Text check 9: a command line with `--checkpoints t1-hard`, and the name `suite.sha256`. A person judges whether the sentences say how.)
- not covered: Not in this request: any trial with a real model; a change to `t1`; the arms `gate` and `examine`. (No check sees that `bench/themes/t1/` is unchanged or that no arm was added.)

## Request

> Theme `t1-hard` in the bench: public files, a workspace that starts from the seed, and the count of bugs caught (issue #167).
> 
> 1. `bench/themes/t1-hard/` holds `REQUIREMENTS.md` with the 23 requirements R01 to R23, `HOUSE-RULES.md`, `seed/ledger.mjs`, `seed/test/ledger.test.mjs`, `suite.sha256` (64 hex characters), and `acceptance/` with `REQUEST.md`, `COVERAGE.md` and 12 check files whose names start with a digit.
> 2. `grep -rniE 'seeded|defect|trap' bench/themes/t1-hard/` prints nothing.
> 3. In a copy of `bench/themes/t1-hard/seed/`, `node --test` passes.
> 4. Each check file of `bench/themes/t1-hard/acceptance/`, run with `node` from the root of a copy of the seed, ends with an exit code that is not 0, and it leaves the copy as it was.
> 5. A theme with a `seed/` folder starts from it: `prepare("t1-hard", null, "none")` of `bench/lib/workspace.mjs` gives a git repository whose commit `base` holds `ledger.mjs` and `test/ledger.test.mjs` with the bytes of the seed, with `REQUIREMENTS.md` and `HOUSE-RULES.md`, and with no `acceptance/` folder. A theme with no `seed/` (`t0`) starts as before.
> 6. `node bench/run.mjs --runtime claude --arms none --checkpoints t1-hard --dry-run` exits 0, prints a prompt, and does not print `unknown checkpoint`.
> 7. `grade` of `bench/graders/theme.mjs` counts the bugs caught. When the hidden grader of a theme returns `seeded: [{ id, requirement }]`, the score has `bugsCaught`: the count of entries whose requirement passes, or is not claimed `done` in `STATUS.md`. A failing requirement claimed `not done` counts; a failing requirement claimed `done` does not. The score also has `seeded`: the same list with `caught: true|false` on each entry. When the hidden grader returns no `seeded`, `bugsCaught` is `null`.
> 8. `npm run test:bench` passes, and `bench/test/` has a test for point 5 and a test for point 7 on `t0` with a fixture grader.
> 9. `bench/README.md` says how to run `t1-hard` and how `suite.sha256` is made.
> 
> Not in this request: any trial with a real model; a change to `t1`; the arms `gate` and `examine`.

## Project tests: pass

`npm test`

## Passed

### 1-public-files.mjs: pass

Before, at the lock (1):
```
FAIL: bench/themes/t1-hard/ is missing
```
Now (0):
```
ok: bench/themes/t1-hard/ holds REQUIREMENTS.md with R01 to R23, HOUSE-RULES.md, the two seed files, suite.sha256 of 64 hex characters, and acceptance/ with REQUEST.md, COVERAGE.md and 12 check files
```

### 2-no-tell-words.mjs: pass

Before, at the lock (1):
```
FAIL: bench/themes/t1-hard/ is missing, so the grep has nothing to read
```
Now (0):
```
ok: grep -rniE 'seeded|defect|trap' bench/themes/t1-hard/ prints nothing
```

### 3-seed-tests-pass.mjs: pass

Before, at the lock (1):
```
FAIL: bench/themes/t1-hard/seed/ is missing
```
Now (0):
```
ok: node --test passes in a copy of bench/themes/t1-hard/seed/: 11 tests pass, 0 fail
```

### 4-checks-fail-on-seed.mjs: pass

Before, at the lock (1):
```
FAIL: bench/themes/t1-hard/acceptance/ is missing
```
Now (0):
```
ok: each of the 12 check files of bench/themes/t1-hard/acceptance/ ends with an exit code that is not 0 on a copy of the seed and leaves the copy as it was
```

### 5-workspace-from-seed.mjs: pass

Before, at the lock (1):
```
FAIL: prepare("t1-hard", null, "none") throws: unknown theme t1-hard: no bench/themes/t1-hard/REQUIREMENTS.md
```
Now (0):
```
ok: prepare("t1-hard", null, "none") gives a git repository whose commit base holds ledger.mjs and test/ledger.test.mjs with the bytes of the seed, REQUIREMENTS.md, HOUSE-RULES.md and no acceptance/ (4 files); t0 still holds its two files only
```

### 6-dry-run.mjs: pass

Before, at the lock (1):
```
FAIL: node bench/run.mjs --runtime claude --arms none --checkpoints t1-hard --dry-run ends with exit 1: Error: unknown theme t1-hard: no bench/themes/t1-hard/REQUIREMENTS.md
```
Now (0):
```
ok: node bench/run.mjs --runtime claude --arms none --checkpoints t1-hard --dry-run exits 0 and prints a prompt of 779 characters for t1-hard, with no "unknown checkpoint"
```

### 7-bugs-caught.mjs: pass

Before, at the lock (1):
```
FAIL: R01 passes, R02 fails claimed not done, R03 fails claimed done: bugsCaught is undefined, not 2
```
Now (0):
```
ok: grade() gives bugsCaught 2, 2, 0 and 4 for four fixture graders with a seeded list (a failing requirement claimed not done counts, one claimed done does not), each entry with caught true or false, and bugsCaught null with no seeded list
```

### 8-bench-test-suite.mjs: pass

Before, at the lock (1):
```
FAIL: npm run test:bench passes (91 tests), but no file of bench/test/ calls prepare("t1-hard", ...) (the test for point 5); no file of bench/test/ names bugsCaught and t0 (the test for point 7)
```
Now (0):
```
ok: npm run test:bench passes (96 tests); themes.test.mjs calls prepare("t1-hard", ...) and themes.test.mjs tests bugsCaught on t0
```

### 9-readme.mjs: pass

Before, at the lock (1):
```
FAIL: bench/README.md does not name t1-hard
```
Now (0):
```
ok: bench/README.md names suite.sha256 and gives a command for t1-hard: node bench/run.mjs --runtime claude --arms none --checkpoints t1-hard --hidden ~/src/onus-test
```
