# Evidence: replace-passing

**pass** · 3 of 3 checks pass · head da8990b · plan c4112e3 · lock 50b522edafc3
2026-12-11T13:23:36.468Z · onus 0.24.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `ecc6a43f9bb8d1510c0e7d108f6ec7df24a7e5a4`

Levels, stated by the author (no script sees if a check drives the real thing): 2 surface, 0 test, 1 structure.

Size: 21 lines added, 4 removed, 4 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: `docs/reference.md` and the page of the core say that a check that passes can be replaced. (Check 3 sees the words in the right row and step; it cannot see that the sentence is right.)

## Voided checks

- voided 2-replace-passing.mjs: replaced by 4-replace-passing.mjs; reason: its fixture leaves the two refused replacement files in the sprint folder, so onus verify says tamper for files that are not locked

## Request

> Plan `docs/plans/core-split.md`, "Changes", part 1, the second addition to the core: a locked check that passes can be replaced. `onus lock <sprint> --void <file> --reason "<text>" --replace <new file>` takes a locked check that passes now, with the same rules for the replacement as for a failing check: a new check file of the sprint, of the same level or a stronger one, that fails at the plan commit. The lock keeps the void; `onus verify` runs the replacement and not the voided check, and the evidence lists the void with its reason. With no `--replace`, a check that passes now is refused as before, and the message names `--replace`. `docs/reference.md` and the page of the core say that a check that passes can be replaced.

## Project tests: pass

`npm test`

## Passed

### 1-no-replace-refused.mjs: pass

Before, at the lock (1):
```
not met: the message does not name --replace: onus: 2-hello.mjs passes now. A check that passes needs no void.
```
Now (0):
```
A check that passes is not voided with no replacement, and the message names --replace.
```

### 3-docs.mjs: pass

Before, at the lock (1):
```
not met: the row of `onus lock` in docs/reference.md has no sentence with "passes" and `--replace`: a check that passes can be replaced
```
Now (0):
```
docs/reference.md and the page of the core say that a check that passes can be replaced with --replace.
```

### 4-replace-passing.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1 --void 2-hello.mjs --reason ... --replace 7-greeting.mjs, for a check that passes: exit 1: onus: 2-hello.mjs passes now. A check that passes needs no void.
```
Now (0):
```
A locked check that passes is replaced by a new check that fails at the plan commit; verify runs the replacement, and the evidence lists the void.
```
