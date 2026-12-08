# Evidence: m1-words

**pass** · 3 of 3 checks pass · head 6abf690+changes · plan e0e99bc · lock 4882cadf9e10
2026-12-07T23:41:17.502Z · onus 0.20.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `2f8e40f7887aa7020230809d98c7f4f005f73e6a`

Levels, stated by the author (no script sees if a check drives the real thing): 0 surface, 0 test, 3 structure.
Each check is a structure check: no check drives the real surface or runs a behaviour test.

Size: 177 lines added, 24 removed, 8 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Build issue #348 of daiyanze/Onus: plan revision 12, part B, item 5 (`docs/plans/assurance-layer.md`).
- not verified: Step 5 of `skills/onus/SKILL.md`: start the writer in the foreground, or start it and end the turn; the runtime gives its report. (Check 1 reads the words of the step; no check sees a lead that waits this way, or a runtime that gives the report.)
- not verified: Do not poll with `sleep`. (Check 2 reads the words; no check sees a lead session that does not poll.)
- not verified: The author's brief (in `SKILL.md`): a check does not run the whole test command of the project; `--tests` runs it. (Check 3 reads the words; no check sees an author that keeps to them.)
- not covered: No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it. (A rule on the checks of this folder; they keep it, and no check proves it.)

## Request

> Build issue #348 of daiyanze/Onus: plan revision 12, part B, item 5 (`docs/plans/assurance-layer.md`).
> 
> 5. The words of the skill. Step 5 of `skills/onus/SKILL.md`: start the writer in the foreground, or start it and end the turn; the runtime gives its report. Do not poll with `sleep`. The author's brief (in `SKILL.md`): a check does not run the whole test command of the project; `--tests` runs it. `SKILL.md` has 80 lines now and stays at 80 lines or fewer, so these words take the place of other lines.
> 
> No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.

## Project tests: pass

`npm test`

## Passed

### 1-writer-wait.mjs: pass

Before, at the lock (1):
```
not met: the step of skills/onus/SKILL.md that starts the writer does not say how the lead waits; it lacks: start it in the foreground; or start it and end the turn; the runtime gives its report
```
Now (0):
```
ok: the writer step of skills/onus/SKILL.md (80 lines, 80 at most): start the writer in the foreground, or start it and end the turn; the runtime gives its report: "5. Writer. Start a subagent with writer.md beside this file as its brief. Give it paths, n..."
```

### 2-no-sleep.mjs: pass

Before, at the lock (1):
```
not met: no sentence of the steps of skills/onus/SKILL.md tells the lead not to poll with sleep
```
Now (0):
```
ok: the steps of skills/onus/SKILL.md (80 lines, 80 at most) say not to poll with sleep, and no sentence says to: "Do not poll with sleep."
```

### 3-brief-tests.mjs: pass

Before, at the lock (1):
```
not met: no item of the author's brief in skills/onus/SKILL.md says a check does not run the whole test command and --tests runs it; the closest lacks: the whole test command of the project; --tests runs it
```
Now (0):
```
ok: the author's brief in skills/onus/SKILL.md (80 lines, 80 at most) says a check does not run the whole test command; --tests runs it: "- A check runs from the root of the repository. It is good only when it ends with exit 0 a..."
```
