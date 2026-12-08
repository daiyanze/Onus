# Evidence: m1-base

**pass** · 4 of 4 checks pass · head da6c12f+changes · plan 9393461 · lock e22511fd8281
2026-12-08T00:24:21.043Z · onus 0.20.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `b181b3a499803a97775917665c78539f2df8ac47`

Levels, stated by the author (no script sees if a check drives the real thing): 4 surface, 0 test, 0 structure.

Size: 546 lines added, 48 removed, 14 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Build issue #350 of daiyanze/Onus: plan revision 12, part B, item 8 (`docs/plans/assurance-layer.md`).
- not covered: The header of `.github/workflows/onus-verify.yml` is made true to this.
- not covered: No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.

## Request

> Build issue #350 of daiyanze/Onus: plan revision 12, part B, item 8 (`docs/plans/assurance-layer.md`).
> 
> 8. The base. `onus ci` gives its base to `onus verify` when the pull request touches one sprint and no more. The rule "work before the plan commit" then holds in the gate, with three limits: it says nothing when the plan commit is in the base; it says nothing for a pull request that touches two sprints or more; a file counts only when its content at the commit before the plan commit is not its content at the base (an earlier sprint that was merged as one commit). The header of `.github/workflows/onus-verify.yml` is made true to this.
> 
> Show it, four cases of `onus ci` in fixture repositories: one sprint, with a work commit before the plan commit: tamper, "work before the plan commit". Two sprints in the pull request: no such line. The plan commit in the base already, with a workflow file in the plan commit: no such line. An earlier sprint that is in the base as one squashed commit: no such line. `scripts/onus.mjs` stays at 360 lines or fewer.
> 
> No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.

## Project tests: pass

`npm test`

## Passed

### 1-one-sprint-early.mjs: pass

Before, at the lock (1):
```
not met: onus ci on one sprint with a work commit (b.txt) before the plan commit: wanted "ci: s1: tamper" and "tamper: work before the plan commit: b.txt", got exit 0: ci: s1: pass | ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci on one sprint with a work commit before the plan commit: exit 2, "ci: s1: tamper", "tamper: work before the plan commit: b.txt"; scripts/onus.mjs has 348 lines (360 or fewer)
```

### 2-two-sprints.mjs: pass

Before, at the lock (1):
```
not met: onus ci on s1 alone, with a work commit (b.txt) before its plan commit: wanted "ci: s1: tamper" and "tamper: work before the plan commit: b.txt", got exit 0: ci: s1: pass | ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci: s1 alone with work before its plan commit is tamper; with s2 added (two sprints) it gives "ci: pass, 2 sprints in this pull request: s1, s2" and no "work before the plan commit" line
```

### 3-plan-in-base.mjs: pass

Before, at the lock (1):
```
not met: onus ci with the base before the work commit (b.txt) and the plan commit: wanted "ci: s1: tamper" and "tamper: work before the plan commit: b.txt", got exit 0: ci: s1: pass | ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci: work before the plan commit is tamper while the base is older; with the plan commit (holding .onus/workflows/triage-desk.md) in the base it gives "ci: pass, 1 sprint in this pull request: s1" and no "work before the plan commit" line
```

### 4-squashed-sprint.mjs: pass

Before, at the lock (1):
```
not met: onus ci on one sprint with a work commit (b.txt) before its plan commit: wanted "ci: s1: tamper" and "tamper: work before the plan commit: b.txt", got exit 0: ci: s1: pass | ci: pass, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci: work before the plan commit is tamper; s1 on a branch cut from s0, with s0 squashed into main, gives "ci: pass, 1 sprint in this pull request: s1" and no "work before the plan commit" line
```
