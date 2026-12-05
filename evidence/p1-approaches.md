# Evidence: p1-approaches

**pass** · 4 of 4 checks pass · head 6a4208a+changes · plan 6a79b58 · lock 62e75a27daf7
2026-12-05T07:22:25.443Z · onus 0.10.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not verified: Each new rule in a script has a test. (Check 4 sees at least one passing test with "approach" in its name; it cannot see that each new rule has its own test.)
- not verified: `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`. (Check 4 counts the lines and finds approach code in `onus-more.mjs`; it cannot see that no other new code went elsewhere.)
- not verified: No new skill, no new dependency. (Check 4 compares the skill folders and the `package.json` dependency lists with a copy taken before the work; it does not look at imports.)

## Request

> Sprint P1, part 1: the approach files (addition 9 of `docs/plans/assurance-layer.md`, section "Approaches").
> 
> - `skills/onus/approaches/INDEX.md`: one line for each approach, its name and its `When`.
> - `skills/onus/approaches/text-to-checks.md`, as the plan writes it.
> - `onus workflow <file>` also checks an approach file: five parts (`When`, `Steps`, `Proof`, `Do not`, `Source`), 60 lines at most, a `Proof` that names at least one check that can fail.
> 
> Rules for this work:
> - Each new rule in a script has a test. `npm run check` passes.
> - `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`.
> - No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-index.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/ is not there
```
Now (0):
```
skills/onus/approaches/INDEX.md has one line for each of the 1 approach files (text-to-checks), each with its name and the text of its When
```

### 2-text-to-checks.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/text-to-checks.md is not there
```
Now (0):
```
skills/onus/approaches/text-to-checks.md holds each sentence of the plan's When, Steps (4, in order), Proof, Do not (4) and Source, has 48 lines, and `onus workflow` passes it (exit 0)
```

### 3-approach-faults.mjs: pass

Before, at the lock (1):
```
not met: a good approach of 15 lines: wanted exit 0 from `onus workflow .onus/approaches/good.md`, got exit 1 and "workflow: no part Note | workflow: the parts are not in order: Steps is before Proof"
```
Now (0):
```
onus workflow passes 2 good approach files (exit 0, 15 and 60 lines) and fails 8 bad ones (61 lines; no When, Steps, Proof, Do not or Source; a Proof with no check that can fail; an empty Proof), each with output that names its fault; workflow files are still checked as workflows
```

### 4-rules-and-limits.mjs: pass

Before, at the lock (1):
```
not met: no passing test in scripts/*.test.mjs has "approach" in its name (node --test --test-name-pattern=approach: # cancelled 0 | # skipped 0 | # todo 0 | # duration_ms 184.285995)
```
Now (0):
```
6 test(s) on approaches pass, npm test and npm run check pass, scripts/onus.mjs has 360 lines (360 at most) and onus-more.mjs holds the approach code, the skills are still onus, petition, spec, and package.json has no new dependency
```
