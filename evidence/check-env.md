# Evidence: check-env

**pass** · 4 of 4 checks pass · head 97ddcc2 · plan 7be0ea9 · lock 4c6d495a99c2
2026-12-11T14:45:31.898Z · onus 0.24.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `8ec1e575ada0dbd9095974ec2e62191436a55c6e`

Levels, stated by the author (no script sees if a check drives the real thing): 3 surface, 0 test, 1 structure.

Size: 47 lines added, 9 removed, 6 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: `skills/onus/SKILL.md` and `docs/reference.md` state the two lines. (Check 4 sees the two forms in the text; it cannot see that the sentences are right.)
- not covered: A check with none of these lines runs as before. (The tests of `scripts/onus.test.mjs` and each locked check of this repository hold it.)

## Request

> Plan `docs/plans/core-split.md`, "Two additions to the core": a check states its folder or its environment. In its first 5 lines a check can state `// cwd: <folder>` (`#` in `.sh` and `.py`): a folder of the repository, relative to its root; `onus lock`, `onus verify` and `onus ci` then run the check from that folder. It can state `// env: NAME=value`, one line for each variable; the check runs with those variables, and `$ONUS_ROOT` in a value is the root of the repository (in `onus ci`, of the clean copy). The lines of one check do not change another check. A check with a `cwd` that is not in the repository (an absolute path, or a path with `..` that leaves it) is refused by `onus lock`, and the message names the `cwd`. A check with none of these lines runs as before. `skills/onus/SKILL.md` and `docs/reference.md` state the two lines.

## Project tests: pass

`npm test`

## Passed

### 1-cwd.mjs: pass

Before, at the lock (1):
```
not met: with two checks that state the cwd lib and read data.txt from it, onus verify s1 ended with exit 1: Node.js v22.23.5 | FAIL 2-in-lib.sh (1) | data.txt is not ready | grep: data.txt: No such file or directory
```
Now (0):
```
A check that states `cwd: lib` runs from lib/ in onus lock, onus verify and onus ci.
```

### 2-env.mjs: pass

Before, at the lock (1):
```
not met: with a check that states two env lines and a check that states none, onus verify s1 ended with exit 1: verify: fail, 1 of 2 checks pass. Evidence: evidence/s1.md | FAIL 1-with-env.mjs (1) | APP_MODE is undefined
```
Now (0):
```
A check that states `env: NAME=value` runs with the variable; $ONUS_ROOT in the value is the root; another check does not get it.
```

### 3-cwd-outside.mjs: pass

Before, at the lock (1):
```
not met: onus lock took a check that states the cwd ../
```
Now (0):
```
onus lock refuses a check whose cwd is not in the repository, and names the cwd.
```

### 4-docs.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/SKILL.md does not state `// cwd:`
```
Now (0):
```
skills/onus/SKILL.md and docs/reference.md state `// cwd:` and `// env:`.
```
