# Evidence: g1-levels

**pass** · 9 of 9 checks pass · head aaf11c1 · plan b87571a · lock 9eeb01732209
2026-12-06T20:40:24.489Z · onus 0.18.0 · node v22.23.5 · runtime unknown · model unknown

Levels, stated by the author (no script sees if a check drives the real thing): 6 surface, 1 test, 2 structure.

Size: 248 lines added, 9 removed, 4 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Plan `docs/plans/assurance-layer.md`, revision 10, "The surface and the levels", items 4 and 5 only, as revision 11, part F, says.
- not verified: Each new check states one level in its first lines: `surface`, `test` or `structure`. These are the three proofs of the author's brief. The author's brief in `skills/onus/SKILL.md` says so, (Check 1 reads the text of the brief; it cannot see an author follow it. Checks 2, 3 and 5 see `onus lock` enforce it.)
- not covered: Reason (lead's choice, for the owner to decide): 133 locked checks of earlier sprints lock a check with no level in a fixture repository, and each of them must still pass. (A reason; check 4 sees a lock with no level taken and valid.)
- not covered: `.onus/surface.md` and `onus surface` are not built. (A check of a thing that is not built passes now, so it cannot be locked.)
- not covered: The checks of this request state their own level too. (Each check of g1-levels states its level on line 1; no check proves it. `onus lock` sees it when the rule is built.)
- not verified: The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; (Check 8 sees the level words there and not in onus.mjs; it cannot see that all the new code is there.)
- not verified: Each new rule has a test in `scripts/`. (Check 9 sees passing tests, with at least 2 tests named "level" in a file that imports onus-more.mjs or onus-probe.mjs; it cannot map each rule to a test.)
- not verified: Each earlier locked check and `npm run test:bench` still pass. (Running each locked check of each earlier sprint, or `npm run test:bench`, is too slow for one check; the gate, `onus ci`, runs the locked checks, and CI runs `npm run test:bench`.)

## Request

> Plan `docs/plans/assurance-layer.md`, revision 10, "The surface and the levels", items 4 and 5 only, as revision 11, part F, says.
> 
> 1. Each new check states one level in its first lines: `surface`, `test` or `structure`. These are the three proofs of the author's brief. The author's brief in `skills/onus/SKILL.md` says so, and `SKILL.md` stays at 80 lines at most.
> 2. A lock states levels when any of its checks states a level (its first checks, or a check that `--add` adds). For a lock that states levels, `onus lock` refuses a check with no level, or with a word that is not a level, with a line that names the check. This holds at `onus lock <sprint>` and at `onus lock <sprint> --add <file>`.
> 3. A lock in which no check states a level is a lock of before this rule: `onus lock` and `--add` take it as before, and it stays valid. Reason (lead's choice, for the owner to decide): 133 locked checks of earlier sprints lock a check with no level in a fixture repository, and each of them must still pass.
> 4. The lock chain of sprint N1 holds for an old lock that gets a new check with a level by `--add`: `onus verify` gives no tamper for it.
> 5. Next to the result line, the evidence gives the count of each level and the words "stated by the author". When each check is a `structure` check, the first part of the evidence says so. When no check states a level, the evidence says that no level is stated.
> 6. `.onus/surface.md` and `onus surface` are not built.
> 
> The checks of this request state their own level too. The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; `scripts/onus.mjs` stays at 360 lines at most. Each new rule has a test in `scripts/`. Each earlier locked check and `npm run test:bench` still pass.

## Project tests: pass

`npm test`

## Passed

### 1-brief-levels.mjs: pass

Before, at the lock (1):
```
not met: no item of the author's brief says "level" and names surface, test and structure (10 items; items with "level": 0)
```
Now (0):
```
the author's brief has the item on the level (surface, test, structure, in the first lines), and SKILL.md has 80 lines (at most 80)
```

### 2-lock-refuses.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1, where 1-hello.sh states level surface and 2-bye.sh states no level: wanted exit not 0, a line that names 2-bye.sh and no LOCK.json; got exit 0, no line that names 2-bye.sh, a LOCK.json (locked: 2 checks, lock 0c2999025cbd. Commit acceptance/s1/ alone, before any work.)
```
Now (0):
```
onus lock refuses, in a lock that states levels, a check with no level and a check with the word unit (exit not 0, a line that names 2-bye.sh, no LOCK.json), and locks the same checks with levels
```

### 3-add-refuses.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1 --add 2-bye.sh (no level) in a lock that states levels: wanted exit not 0, a line that names 2-bye.sh and the same lock; got exit 0, no line that names it, a changed lock (locked: 2 checks, lock 06f31433b908. Commit acceptance/s1/ alone, before any work.)
```
Now (0):
```
onus lock --add refuses, in a lock that states levels, a check with no level and a check with the word unit (exit not 0, a line that names the file, the lock the same), and takes a check with the level structure
```

### 4-old-lock.mjs: pass

Before, at the lock (1):
```
not met: onus verify passes, but the evidence of a lock with no level does not say that no level is stated. Its first lines: # Evidence: s1 /  / **pass** · 2 of 2 checks pass · head e74564d · plan d39c254 · lock d1e299ec6aa6 / 2026-12-06T20:38:50.139Z · onus 0.18.0 · node v22.23.5 · runtime unknown · model unknown
```
Now (0):
```
a lock with no level is taken by onus lock and --add, onus verify passes with no tamper, and the evidence says: Levels: no level is stated by the checks (a lock of before the level rule).
```

### 5-old-lock-add-level.mjs: pass

Before, at the lock (1):
```
not met: after --add of a check with a level, the old lock states levels; onus lock s1 --add 3-more.sh (no level) must be refused: got exit 0, no line that names it, a changed lock (locked: 3 checks, lock 30739a64dcab. Commit acceptance/s1/ alone, before any work.)
```
Now (0):
```
an old lock takes a check with a level by --add, then refuses an --add with no level (it states levels), and onus verify gives no tamper: verify: pass, 2 of 2 checks pass. Evidence: evidence/s1.md
```

### 6-evidence-counts.mjs: pass

Before, at the lock (1):
```
not met: next to the result line, the evidence does not give the count of surface (3), test (2), structure (1). Lines: **pass** · 6 of 6 checks pass · head a549d3c · plan 3d5145e · lock 37026e2dd5c5 / 2026-12-06T20:38:50.655Z · onus 0.18.0 · node v22.23.5 · runtime unknown · model unknown / Size: 1 lines added, 1 removed, 1 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit) / > Sprint s1.
```
Now (0):
```
next to the result line, the evidence gives the count of each level, stated by the author: Levels, stated by the author (no script sees if a check drives the real thing): 3 surface, 2 test, 1 structure.
```

### 7-all-structure.mjs: pass

Before, at the lock (1):
```
not met: each check states structure, but the first part of the evidence does not say so. First part: # Evidence: s1 / **pass** · 2 of 2 checks pass · head 08e0e83 · plan 9f16356 · lock 0423e542674b / 2026-12-06T20:38:50.859Z · onus 0.18.0 · node v22.23.5 · runtime unknown · model unknown / Size: 1 lines added, 1 removed, 1 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)
```
Now (0):
```
when each check states structure, the first part of the evidence says so (Each check is a structure check: no check drives the real surface or runs a behaviour test.), and not when one check states surface
```

### 8-code-place.mjs: pass

Before, at the lock (1):
```
not met: the three levels ("surface", "test", "structure") are not in scripts/onus-more.mjs or scripts/onus-probe.mjs
```
Now (0):
```
scripts/onus.mjs has 350 lines (at most 360), and the levels are in scripts/onus-more.mjs, not in scripts/onus.mjs
```

### 9-rule-tests.mjs: pass

Before, at the lock (1):
```
not met: 0 tests in the files that import onus-more.mjs or onus-probe.mjs have names that say "level"; wanted at least 2 (the refusal and the counts in the evidence)
```
Now (0):
```
the 1 test files with the 8 tests of the levels pass (files that import onus-more.mjs or onus-probe.mjs)
```
