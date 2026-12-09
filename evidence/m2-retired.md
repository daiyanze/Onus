# Evidence: m2-retired

**pass** · 3 of 3 checks pass · head 131bb9b · plan 3ead06c · lock 8b71b46350e5
2026-12-09T11:37:06.523Z · onus 0.22.0 · node v26.7.0 · runtime unknown · model unknown

Work state (git tree): `544e6fb777f588eb8653aeb946f590471b4f4fbd`

Levels, stated by the author (no script sees if a check drives the real thing): 2 surface, 1 test, 0 structure.

Size: 128 lines added, 10 removed, 6 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: The owner, in chat (2026-12-09), on sprint M2: "批准那 4 条退役，让 onus ci 读 RETIRED.md" (approve the 4 retirements, and make `onus ci` read RETIRED.md). Base branch: sprint/M2. (Context; no check reads which 4 lines the owner approved. Check 3 takes as its base the parent of the commit that first adds acceptance/m2-retired/LOCK.json, else HEAD.)
- not verified: With no `RETIRED.md`, `onus ci` is as before. (Checks 1 and 2 see a broken check fail with no `RETIRED.md`; that is true now, so it is a part of checks that fail for other reasons, and it covers one case, not every behaviour of `onus ci`.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 3 sees at least 2 new passing tests that reach `RETIRED.md`, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines. No new skill, no new dependency. (Check 3 holds these as limits; they are true now, so they cannot make a check fail before the work.)

## Request

> The owner, in chat (2026-12-09), on sprint M2: "批准那 4 条退役，让 onus ci 读 RETIRED.md" (approve the 4 retirements, and make `onus ci` read RETIRED.md). Base branch: sprint/M2.
> 
> `onus ci` reads `acceptance/RETIRED.md`. A locked check whose path is on a line of that file in the form `- acceptance/<sprint>/<file>:` (the same form the history step of `check.yml` reads) does not run in `onus ci` and does not count as a failure; `onus ci` prints one line that names each check it skipped and says it is retired. A check that is not on such a line runs as before. With no `RETIRED.md`, `onus ci` is as before.
> 
> Also:
> - No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines. No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-retired-skipped.mjs: pass

Before, at the lock (1):
```
not met: acceptance/s1/2-keep.sh is on a line of acceptance/RETIRED.md, but onus ci ran it; exit 1: ci: s1: fail |   FAIL 2-keep.sh | ci: fail, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci: with no RETIRED.md, s1 fails on acceptance/s1/2-keep.sh as before; with "- acceptance/s1/2-keep.sh:" in RETIRED.md, exit 0, "ci: pass", acceptance/s1/2-keep.sh not run, acceptance/s1/1-hello.sh run, "retired, not run (acceptance/RETIRED.md): acceptance/s1/2-keep.sh"
```

### 2-others-run.mjs: pass

Before, at the lock (1):
```
not met: acceptance/s1/2-keep.sh is retired, but onus ci ran it or gives a FAIL line for it; exit 1: ci: s1: fail |   FAIL 1-hello.sh |   FAIL 2-keep.sh | ci: fail, 1 sprint in this pull request: s1
```
Now (0):
```
onus ci: acceptance/s1/1-hello.sh (in prose, with no colon, and as s9's file in RETIRED.md) runs and fails s1; acceptance/s1/2-keep.sh skipped as retired; with no RETIRED.md both run and fail
```

### 3-tests-limits.mjs: pass

Before, at the lock (1):
```
not met: no test file under scripts/ differs from HEAD
```
Now (0):
```
scripts/onus-retired.test.mjs: 3 tests (base 0), all pass; scripts/onus.mjs 349 lines; no new skill, no new dependency
```
