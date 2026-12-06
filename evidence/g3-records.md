# Evidence: g3-records

**pass** · 3 of 3 checks pass · head 59b66c4 · plan 4f47d50 · lock 6f77b2a84a9f
2026-12-06T16:18:50.442Z · onus 0.17.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Plan `docs/plans/assurance-layer.md`, revision 10, "Status, size and records", items 4 and 5, as revision 11, part F, changes them.
- not verified: 1. `VALIDATION.md` gets a section on the core as it is now. It says what the evidence files (`evidence/*.md`) show and what no run has shown. (Check 1 sees a new section that names `evidence/` and only evidence files that are there; it cannot see that the section says truly what they show, or what no run has shown.)
- not verified: The trial runs of `onus run` and the first night (revision 11, part G) are "not run". (Check 1 sees a line with `onus run` and a line with the night, each with "not run"; it cannot see that no such run took place.)
- not verified: 2. The table "Status of each part" of `VALIDATION.md` marks each part that no longer ships. (Check 2 takes a part as gone when its first cell names a skill or a file that is now only under `bench/legacy/`, and sees a mark as new words or a new column; it cannot judge a part with no such name, for example "Second-model review".)
- not verified: 4. The README rows of `onus run` stay "not confirmed yet". (It holds before the work, so it is folded into check 1 as a step that must stay true.)
- not verified: 5. `VALIDATION.md` and the README name Breaker Delta only as the past of the method. (Folded into check 1: the new section does not name it, and the README files name it only in the section on the old method; check 1 cannot read whether the other lines of `VALIDATION.md` speak of the past.)
- not verified: This change adds no new link to that project. (It holds before the work, so it is folded into check 1, which compares the links in the three files with the base `a6afc41`.)

## Request

> Plan `docs/plans/assurance-layer.md`, revision 10, "Status, size and records", items 4 and 5, as revision 11, part F, changes them.
> 
> 1. `VALIDATION.md` gets a section on the core as it is now. It says what the evidence files (`evidence/*.md`) show and what no run has shown. The trial runs of `onus run` and the first night (revision 11, part G) are "not run".
> 2. The table "Status of each part" of `VALIDATION.md` marks each part that no longer ships.
> 3. `output-styles/onus.md` names no skill and no folder that is gone. Today it names the skill `cross-examine` and the folder `.runs/`.
> 4. The README rows of `onus run` stay "not confirmed yet".
> 5. `VALIDATION.md` and the README name Breaker Delta only as the past of the method. This change adds no new link to that project.

## Project tests: pass

`npm test`

## Passed

### 1-core-now.mjs: pass

Before, at the lock (1):
```
not met: VALIDATION.md has no new "## " section
```
Now (0):
```
ok: VALIDATION.md has a new section "The core now" on the core now, with the evidence files, and `onus run` trials and the first night "not run"; the README rows of `onus run` stay "not confirmed yet"; Breaker Delta only in the old method, no new link (base a6afc41)
```

### 2-status-marks.mjs: pass

Before, at the lock (1):
```
not met: 12 of 12 rows of parts that no longer ship have no mark: The loop, PR format, lessons rules (`docs/developm; `cross-examine` (named `review` there, `pr-review`; `cross-examine`: a line per acceptance criterion; `cross-examine`: a verdict covers one commit; late; `cross-examine`: the exact posting command, and re; `take-case` (named `next` there); `docket` (named `long-run` there); `docket`: merging under the owner's grant; `charter` (named `adopt` in this repository at fir; `evidence-kit` (named `make-verify-skill` in this ; `brief`; `check-plan.mjs` (`brief`'s plan check)
```
Now (0):
```
ok: each of the 12 rows of "Status of each part" whose part no longer ships is marked, and the `petition` row is not
```

### 3-output-style.mjs: pass

Before, at the lock (1):
```
not met: output-styles/onus.md names what is gone: the skill cross-examine ("cross-examine"); the folder .runs/; the path .runs/<date>-<skill>-report.md (no .runs in git)
```
Now (0):
```
ok: output-styles/onus.md names no skill of the old method, no .runs/, and no path that git does not hold
```
