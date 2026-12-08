# Evidence: m1-history

**pass** · 4 of 4 checks pass · head a552ff5 · plan e37b332 · lock b790a317c887
2026-12-07T23:09:10.183Z · onus 0.20.0 · node v22.23.5 · runtime unknown · model unknown

Levels, stated by the author (no script sees if a check drives the real thing): 1 surface, 0 test, 3 structure.

Size: 11 lines added, 4 removed, 4 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Build issue #346 of daiyanze/Onus: plan revision 12, part B, items 1, 2 and 6 (`docs/plans/assurance-layer.md`).
- not verified: The step "Each locked check of each sprint still passes" of `.github/workflows/check.yml` runs only for a push to `main` and for a pull request whose base is `main`. (Check 1 reads the file and evaluates its condition with the event of each case; no check can run GitHub Actions.)
- not verified: `skills/onus/writer.md` says: the writer runs `onus verify` of its own sprint, and not the checks of other sprints. (Check 2 reads the words; no check sees what a writer agent then runs.)
- not verified: The owner agreed (chat, 2026-12-07) that the check `acceptance/n2-gate/4-caller.mjs` is retired for this. (Check 4 sees the line and the words; no check can see the owner's chat.)
- not covered: No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it. (A rule for the checks themselves: none of them runs `npm test`.)

## Request

> Build issue #346 of daiyanze/Onus: plan revision 12, part B, items 1, 2 and 6 (`docs/plans/assurance-layer.md`).
> 
> 1. The history step. The step "Each locked check of each sprint still passes" of `.github/workflows/check.yml` runs only for a push to `main` and for a pull request whose base is `main`. The name of the step and its script do not change: locked checks read them.
> 2. The writer. `skills/onus/writer.md` says: the writer runs `onus verify` of its own sprint, and not the checks of other sprints. `writer.md` stays at 40 lines or fewer.
> 6. The caller. `.github/workflows/onus.yml` does not set `probe`. The job `probe` of `.github/workflows/onus-verify.yml` and its inputs stay. The owner agreed (chat, 2026-12-07) that the check `acceptance/n2-gate/4-caller.mjs` is retired for this: it gets its line in `acceptance/RETIRED.md` with the words "owner, chat, 2026-12-07".
> 
> Show it: the condition of the history step, read from `check.yml` and evaluated with the event of each case, is true for a push to `main` and for a pull request to `main`, and false for a push to `sprint/x` and for a pull request to `sprint/x`.
> 
> No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.

## Project tests: pass

`npm test`

## Passed

### 1-history-step.mjs: pass

Before, at the lock (1):
```
not met: for a push to sprint/x, the condition of the step is true, not false (if: null)
```
Now (0):
```
the step "Each locked check of each sprint still passes" of check.yml keeps its name and script; its condition ("github.ref == 'refs/heads/main' || github.base_ref == 'main'") is a push to main: true, a pull request to main: true, a push to sprint/x: false, a pull request to sprint/x: false, and the other steps still run
```

### 2-writer.mjs: pass

Before, at the lock (1):
```
not met: no unit of skills/onus/writer.md says the writer runs onus verify of its own sprint and not the checks of other sprints; the closest lacks: the checks of other sprints ("3. **Verify.** Commit the work, then run `onus verify <sprint>`. Fix what did not pass and run it ag")
```
Now (0):
```
skills/onus/writer.md (29 lines, 40 at most) says the writer runs onus verify of its own sprint and not the checks of other sprints: "3. **Verify.** Commit the work, then run `onus verify <sprint>`. Fix what did not pass and run it again, until it passes"
```

### 3-caller.mjs: pass

Before, at the lock (1):
```
not met: the job onus of onus.yml sets probe: true
```
Now (0):
```
onus.yml calls onus-verify.yml without probe; onus-verify.yml keeps the job probe (needs verify, runs onus probe) and the inputs probe, blocks (boolean, false) and setup
```

### 4-retired.mjs: pass

Before, at the lock (1):
```
not met: acceptance/RETIRED.md has 0 lines for acceptance/n2-gate/4-caller.mjs, not 1
```
Now (0):
```
acceptance/RETIRED.md retires acceptance/n2-gate/4-caller.mjs with "owner, chat, 2026-12-07", and the history step skips it
```
