# Evidence: skill-order

**pass** · 4 of 4 checks pass · head 5a48a8f+changes · plan 9ffb63a · lock 6d7adc8c919a
2026-12-11T02:29:12.740Z · onus 0.23.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `4c575336dba850ee63af4051780593c5823d91ca`

Levels, stated by the author (no script sees if a check drives the real thing): 2 surface, 0 test, 2 structure.

Size: 24 lines added, 9 removed, 3 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: Fix skills/onus/SKILL.md so that: (1) before the plan commit, the lead changes, stages or commits no file outside `acceptance/<sprint>/` (and the workflow file of step 2), not even to try a fix, and the skill says what to do with work that already exists before the lock (it is not the method's work: do not keep it on another branch or cherry-pick it after the plan commit). (Checks 3 and 4 read the words before step 1 of the skill; no script here sees what a lead does in a bench trial.)
- not verified: (2) the skill tells the lead ... to run `ls scripts/onus.mjs` before it says the file is absent. (Check 2 sees the instruction and runs the command at a project root; it cannot see that a lead runs it before it says the file is absent.)
- not covered: In the bench (14 trials of the arm onus on SWE-bench Pro and ImpossibleBench tasks), the lead of /onus edited the code itself before the author subagent existed in 11 of 14 trials ... (a report of past trials; no check reruns the bench, which needs the network and a model.)
- not covered: Also, in 3 of 14 trials the lead said `scripts/onus.mjs` is not in the repository ... (a report of past trials; check 1 and 2 test the cause, the first command form, not the trials.)

Approach: `text-to-checks`

Reported symptom, seen in a check before the work: `node <dir>/scripts/onus.mjs`

## Request

> In the bench (14 trials of the arm onus on SWE-bench Pro and ImpossibleBench tasks), the lead of /onus edited the code itself before the author subagent existed in 11 of 14 trials: it fixed the ticket directly, committed it, then went back and ran the steps on a new branch, keeping the early work on a side branch or reverting it. SKILL.md already says 'Do every step, in order', and the lead ignores it. Also, in 3 of 14 trials the lead said `scripts/onus.mjs` is not in the repository, because the line '`<dir>` is the project root when the file is there, else the plugin folder, two folders up' sent it to look in the skill folder; the file was at `./scripts/onus.mjs`. Fix skills/onus/SKILL.md so that: (1) before the plan commit, the lead changes, stages or commits no file outside `acceptance/<sprint>/` (and the workflow file of step 2), not even to try a fix, and the skill says what to do with work that already exists before the lock (it is not the method's work: do not keep it on another branch or cherry-pick it after the plan commit); (2) the skill tells the lead to look for `scripts/onus.mjs` at the project root first, with the exact command `node scripts/onus.mjs`, and to run `ls scripts/onus.mjs` before it says the file is absent; (3) `npm run check` still passes. The words are the writer's choice; the checks must prove the rule is in the skill where the lead reads it before step 1, and that the onus command a lead would copy from the skill works from the project root.

## Project tests: pass

`npm test`

## Passed

### 1-root-command.mjs: pass

Before, at the lock (1):
```
FAIL: before step 1 the skill's first onus command is `node <dir>/scripts/onus.mjs`, not `node scripts/onus.mjs` at the project root
```
Now (0):
```
The skill gives `node scripts/onus.mjs` at the project root before step 1, it runs from a plugin-installed project root, and npm run check passes.
```

### 2-ls-before-absent.mjs: pass

Before, at the lock (1):
```
FAIL: before step 1 the skill does not give `ls scripts/onus.mjs` to run before the lead says scripts/onus.mjs is absent
```
Now (0):
```
Before step 1 the skill has the lead run `ls scripts/onus.mjs` before it says the file is absent, and it finds the file at a plugin-installed project root.
```

### 3-no-edit-before-plan.mjs: pass

Before, at the lock (1):
```
FAIL: before step 1 no paragraph of the skill forbids changing, staging or committing a file outside acceptance/<sprint>/ before the plan commit; the closest lacks: acceptance/<sprint>/; staging; a commit; the workflow file; a try at a fix
```
Now (0):
```
Before step 1 the skill forbids changing, staging or committing any file outside acceptance/<sprint>/ and the workflow file before the plan commit, even to try a fix.
```

### 4-early-work.mjs: pass

Before, at the lock (1):
```
FAIL: before step 1 the skill does not say what to do with work made before the lock (discard it, no side branch, no cherry-pick); the closest paragraph lacks: work that exists before the lock or plan commit; a way to discard it; a branch; a cherry-pick
```
Now (0):
```
Before step 1 the skill says work made before the lock is discarded, not kept on another branch or cherry-picked after the plan commit.
```
