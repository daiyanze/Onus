# Evidence: confirm

**pass** · 4 of 4 checks pass · head d42ec09 · plan e1d3ea0 · lock 0674b1e637dc
2026-12-11T23:11:50.584Z · onus 0.25.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `f48eac01c7ce276ce45940d9cca74fc582ac20cd`

Levels, stated by the author (no script sees if a check drives the real thing): 3 surface, 0 test, 1 structure.

Size: 309 lines added, 17 removed, 7 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: When there is none, the line says so. (No check has a check file with no such comment line; a test of `scripts/` holds it.)
- not covered: It refuses words that are not one line. (Check 3 gives empty words only; a test of `scripts/` holds words of two lines.)
- not covered: A lock of before this rule works as before; without `--confirm`, everything is as before: no new output, no new file, no new rule. (A check for it passes before the work, so it cannot be locked. The tests of `scripts/` and each locked check of this repository hold it.)
- not covered: `--void`, `--add` and `--replace` after a confirmed plan commit work as before, and need no new confirmation. (A test of `scripts/` holds `--add` and `--void` after a confirmation.)
- not covered: The tamper rules for the check files stay as they are. (Check 1 sees only that `CONFIRMED.md` is not tamper. The tests of `scripts/` and the locked checks of the other sprints hold the rules for the check files.)
- not covered: `skills/lead/SKILL.md` does not change. (It is so before the work; the diff of the PR shows it.)
- not verified: The script cannot prove that a person wrote the words; it records them, and the evidence and the PR show them. (No script can see who wrote the words. Check 4 sees only that `docs/reference.md` has the two flags.)
- not verified: `skills/onus/SKILL.md`, `docs/reference.md`, `README.md` and `README.zh-CN.md` say when and how to use `--confirm`. (Check 4 sees the flags in the text; it cannot see that the sentences are right, or that the step "Lock" has 3 added lines at most.)

## Request

> A wrong check that is locked at the start wastes the whole run. So the person can look at the list of checks one time, before the work starts. This is optional, and it is in the core (`/onus`, one session, no subagent). `onus lock <sprint> --confirm`, with the usual flags of a lock, locks as now, and the lock states that it wants a confirmation; a lock of before this rule works as before. After the `locked:` line it prints the list for the person: one line for each check (the file, its level, and the sentence that says what it proves: the first comment line of the check that is not a head line `level:`, `cwd:`, `env:` or `test:`; when there is none, the line says so), then each `- not covered:` and `- not verified:` line of `COVERAGE.md`, then one instruction for the agent: show this list to the person and stop; when the person agrees, run `onus lock <sprint> --confirmed "<the person's words>"` and then make the plan commit; when the person wants a change, correct the checks and lock again with `--confirm`. `onus lock <sprint> --confirmed "<the person's words>"` records the confirmation of the current lock: it writes `acceptance/<sprint>/CONFIRMED.md` with the id of the lock, the date and the words. It does not change the id of the lock. It refuses words that are empty or not one line, a sprint with no lock, and a lock that does not want a confirmation. `CONFIRMED.md` is not tamper by itself, and the tamper rules for the check files stay as they are. The confirmation must come before the work: when the lock of the plan commit wants a confirmation, `onus verify` and `onus ci` say tamper (exit 2, with one `tamper:` line that says that the person did not confirm the checks before the work) unless the plan commit holds a `CONFIRMED.md` that names the id of that lock. A `CONFIRMED.md` that is added or changed after the plan commit does not count. A lock that is made again (a new id) after a confirmation needs a new confirmation. The evidence has one line with the person's words. Without `--confirm`, everything is as before: no new output, no new file, no new rule. `--void`, `--add` and `--replace` after a confirmed plan commit work as before, and need no new confirmation. `skills/onus/SKILL.md` (the step "Lock", 3 added lines at most) says when to use `--confirm`: when the person asked to see the checks first, or when the request is large or not clear; then show the list and stop; continue after the person's answer with `--confirmed`. `docs/reference.md` states the two flags, and the limit in one sentence: the script cannot prove that a person wrote the words; it records them, and the evidence and the PR show them. `README.md` and `README.zh-CN.md` have one sentence each where they describe the core flow. `skills/lead/SKILL.md` does not change.

## Project tests: pass

`npm test`

## Passed

### 1-confirm-flow.mjs: pass

Before, at the lock (1):
```
not met: after the `locked:` line, onus lock s1 --confirm does not print a line with 1-greet.mjs, its level surface and its sentence
```
Now (0):
```
onus lock --confirm prints the checks for the person; with --confirmed before the plan commit, verify and ci pass, and the evidence has the person's words.
```

### 2-not-confirmed.mjs: pass

Before, at the lock (1):
```
not met: with a lock that wants a confirmation and no CONFIRMED.md in the plan commit, onus verify ended with exit 0, not with tamper: verify: pass, 2 of 2 checks pass, 1 not covered, 0 not verified. Evidence: evidence/s1.md
```
Now (0):
```
A lock with --confirm and no confirmation in the plan commit is tamper for onus verify and onus ci; a confirmation after the plan commit does not count.
```

### 3-refusals.mjs: pass

Before, at the lock (1):
```
not met: with no lock, onus lock s1 --confirmed ended with exit 0
```
Now (0):
```
onus lock --confirmed is refused with no lock, with a lock that wants no confirmation and with empty words; a lock made again needs a new confirmation.
```

### 4-docs.mjs: pass

Before, at the lock (1):
```
not met: the step "Lock" of skills/onus/SKILL.md does not state `--confirm`
```
Now (0):
```
The step "Lock" of the core page and the row of `onus lock` in the reference state --confirm and --confirmed; the two READMEs state --confirm.
```
