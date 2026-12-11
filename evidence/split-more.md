# Evidence: split-more

**pass** · 3 of 3 checks pass · head 8d347de · plan 1dbff21 · lock 2ef0319c7ac0
2026-12-11T11:13:25.074Z · onus 0.23.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `be2e20fcec049be0180a7aed154b44b1dfd04cbc`

Levels, stated by the author (no script sees if a check drives the real thing): 2 surface, 0 test, 1 structure.

Size: 395 lines added, 366 removed, 11 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: No behaviour changes when the file is there. (Check 2 sees four answers of the moved commands; the tests of `scripts/` hold the rest.)
- not covered: The tests pass. (`onus lock --tests "npm test"` runs them.)

## Request

> Plan `docs/plans/core-split.md`, "Sequence", step 3, as the first cut: move the commands of the method and the long tail that the gate does not use (`onus examine`, `onus tokens`, `onus brief`) from `scripts/onus-more.mjs` to a new file, `scripts/onus-lead.mjs`. No behaviour changes when the file is there. The core (`scripts/onus.mjs`, `scripts/onus-more.mjs`: lock, verify, ci, status) imports nothing from the new file and works when it is absent; then each moved command stops with one line that names the missing file. The plugin and the bench take the new file. The tests pass.

## Project tests: pass

`npm test`

## Passed

### 1-core-alone.mjs: pass

Before, at the lock (1):
```
not met: onus brief with no onus-lead.mjs: exit 1, and the output does not name scripts/onus-lead.mjs: onus: brief: no evidence/s1.md. Run onus verify s1.
```
Now (0):
```
With no onus-lead.mjs, onus status and onus ci work, and brief, examine and tokens each name the missing file in one line.
```

### 2-lead-there.mjs: pass

Before, at the lock (1):
```
not met: no file scripts/onus-lead.mjs
```
Now (0):
```
With onus-lead.mjs there, onus brief, onus examine and onus tokens answer as before the move.
```

### 3-boundary.mjs: pass

Before, at the lock (1):
```
not met: no file scripts/onus-lead.mjs
```
Now (0):
```
The core has no static import of onus-lead.mjs, which holds brief, examine and tokens; the plugin and the bench take the file.
```
