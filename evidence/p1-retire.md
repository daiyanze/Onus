# Evidence: p1-retire

**pass** · 2 of 2 checks pass · head 8c6bd58+changes · plan ce591f5 · lock 0a1a1d48b778
2026-12-05T07:14:10.474Z · onus 0.10.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: No new skill, no new dependency.

## Request

> Sprint P1, part 0: retire a locked check that holds only for its own PR.
> 
> `acceptance/plan-r8/1-revision-8.mjs` fails when any file under `skills/` or `scripts/` differs from commit 92bf6a4. So the CI step "Each locked check of each sprint still passes" (`.github/workflows/check.yml`) fails for every PR after it that changes a skill or a script.
> 
> - `acceptance/RETIRED.md`: one line for each retired check, `- <path of the check>: <reason>`. It holds `acceptance/plan-r8/1-revision-8.mjs`.
> - The CI step skips each check on that list and prints one line for each check it skips. It still fails on any other check that fails.
> - No locked file changes.
> 
> Rules for this work:
> - `npm run check` passes.
> - No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-retired-list.mjs: pass

Before, at the lock (1):
```
not met: acceptance/RETIRED.md is missing
```
Now (0):
```
ok: acceptance/RETIRED.md lists 1 retired check(s) as "- <path>: <reason>", acceptance/plan-r8/1-revision-8.mjs among them; none of the 235 locked files differs from the base 460c592; npm run check passes
```

### 2-ci-skips.mjs: pass

Before, at the lock (1):
```
not met: acceptance/RETIRED.md is missing, so the step has no list to skip
```
Now (0):
```
ok: the CI step skips each retired check with one line each (acceptance/plan-r8/1-revision-8.mjs with the real list; two with a test list), runs the others, and still fails on acceptance/s2/1-broken.mjs, which is not retired
```
