# Evidence: g3-status

**pass** · 7 of 7 checks pass · head 56ed74c · plan 93436fb · lock ac8e207943bf
2026-12-06T17:11:00.459Z · onus 0.17.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Plan `docs/plans/assurance-layer.md`, revision 10, "Status, size and records", items 1 and 2, as revision 11, part F, changes them.
- not verified: Then it prints one line with the next action. (Check 1 sees a last line after the request lines; check 5 sees that it names the stopped request r2. No check judges that the action is the right one.)
- not verified: 2. `onus status --all` prints one line for each sprint that has a lock in the work tree or at the head of a branch `onus/<sprint>`: its state, the result line of its evidence, and the reason of `BLOCKED.md` when there is one. (Check 3 sees "pass"/"blocked" and "N of M" of the result line, not the whole line; it takes the "missing:" or the "criterion:" text of BLOCKED.md as the reason.)
- not verified: 3. A session that starts on a sprint branch runs `onus status` first: `skills/onus/SKILL.md` says so, and stays at 80 lines at most. (Check 4 reads the text of SKILL.md; no check sees a session run `onus status` first.)
- not verified: The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; (Check 6 sees the state words in those files and not in onus.mjs; it cannot see that all the new code is there.)
- not verified: Each new rule has a test in `scripts/`. (Check 7 sees passing tests, with at least 3 tests named "status" in a file that imports onus-more.mjs or onus-probe.mjs; it cannot map each rule to a test.)

## Request

> Plan `docs/plans/assurance-layer.md`, revision 10, "Status, size and records", items 1 and 2, as revision 11, part F, changes them.
> 
> 1. `onus status` prints one line for each request of the current sprint branch: `not locked`, `locked`, `verified` or `merged`. Then it prints one line with the next action. It reads the branches, each `LOCK.json` and the evidence files. It writes no log file.
> 2. `onus status --all` prints one line for each sprint that has a lock in the work tree or at the head of a branch `onus/<sprint>`: its state, the result line of its evidence, and the reason of `BLOCKED.md` when there is one.
> 3. A session that starts on a sprint branch runs `onus status` first: `skills/onus/SKILL.md` says so, and stays at 80 lines at most.
> 4. In a fixture repository, a sprint stopped after the lock of its second request: `onus status` names that request and the next action, and `onus status --all` gives one line for each locked sprint, with the reason of a `BLOCKED.md`.
> 
> The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; `scripts/onus.mjs` stays at 360 lines at most. Each new rule has a test in `scripts/`.

## Project tests: pass

`npm test`

## Passed

### 1-states.mjs: pass

Before, at the lock (1):
```
not met: onus status on sprint/s1 gave exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
onus status on sprint/s1 gives r1 merged, r2 verified, r3 locked, r4 not locked (one line each, not old or b1), then the next action: next: merge onus/r2 into sprint/s1 when each status of its PR is green
```

### 2-no-write.mjs: pass

Before, at the lock (1):
```
not met: onus status gave exit 1 and no output; wanted exit 0 with output
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
onus status and onus status --all exit 0 with output and write no file: refs, work tree and .git are the same
```

### 3-all.mjs: pass

Before, at the lock (1):
```
not met: onus status --all gave exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
onus status --all gives one line for each locked sprint (old, r1, r2, r3, b1; not r4), with state, evidence result and the BLOCKED.md reason: b1: locked on onus/b1 · blocked: see BLOCKED.md · 0 of 1 checks pass · head 15acc08 · waits for: the vendor key for the b1 service
```

### 4-skill-start.mjs: pass

Before, at the lock (1):
```
not met: no paragraph of skills/onus/SKILL.md says that a session on a sprint branch runs `onus status` first
```
Now (0):
```
skills/onus/SKILL.md (80 lines) says a session on a sprint branch runs onus status first: 1. **Branch.** A session that starts on a sprint branch runs `onus status` first. Give the work a short name, `<sprint>`
```

### 5-stopped-sprint.mjs: pass

Before, at the lock (1):
```
not met: onus status gave exit 1, wanted 0
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
stopped after the lock of r2: onus status gives r2 locked and the next action "next: continue the writer of r2 on onus/r2, until onus verify r2 passes"; --all gives r1, r2, b1 with the BLOCKED.md reason
```

### 6-code-place.mjs: pass

Before, at the lock (1):
```
not met: onus status gave exit 1 and no state line
onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>
```
Now (0):
```
scripts/onus.mjs has 350 lines (at most 360), onus status works, and its states are in onus-more.mjs or onus-probe.mjs
```

### 7-rule-tests.mjs: pass

Before, at the lock (1):
```
not met: 0 tests in the files that import onus-more.mjs or onus-probe.mjs have names that say "status"; wanted at least 3 (one for each rule)
```
Now (0):
```
the tests in scripts/ pass (14 files), with 5 tests of onus status
```
