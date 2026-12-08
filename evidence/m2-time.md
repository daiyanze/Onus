# Evidence: m2-time

**pass** · 5 of 5 checks pass · head d4521fe · plan 9396d19 · lock de4e62a50797
2026-12-08T09:42:36.682Z · onus 0.21.0 · node v26.7.0 · runtime unknown · model unknown

Work state (git tree): `19193340e3931668321e1c5b8c4a604de70e426b`

Levels, stated by the author (no script sees if a check drives the real thing): 4 surface, 1 test, 0 structure.

Size: 94 lines added, 12 removed, 4 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, item 3 (issue #353). Base branch: sprint/M2. (Context, not a behaviour; check 5 takes as its base the parent of the commit that first adds acceptance/m2-time/LOCK.json, else HEAD.)
- not verified: `onus tokens` prints the count of runs, their seconds, and the three slowest checks. (Checks 2 and 3 find a line with "run", the count and seconds figures, and the check names in order; they cannot judge the words around them.)
- not verified: An old line of the run log has no times. `onus tokens` and `onus verify` must take such a line as it is. (Check 3 accepts a count of 2 runs or of 1 timed run: the request does not say if the old run is counted.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 5 sees at least 2 new passing tests that reach `tokens` and the run log, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency. (Check 5 holds these as limits; they are true now, so they cannot make it fail before the work.)

## Request

> Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, item 3 (issue #353). Base branch: sprint/M2.
> 
> 3. The time of a check. Each line that `onus verify` writes in the run log holds the milliseconds of each check and of the test command. `onus tokens` prints the count of runs, their seconds, and the three slowest checks.
> 
> Also:
> - An old line of the run log has no times. `onus tokens` and `onus verify` must take such a line as it is. The rule of the same state (revision 12, B.3) must hold with the new lines.
> - In a fixture repository: two runs of `onus verify` on two states, then `onus tokens`: the count of runs, their seconds and the slowest checks.
> - No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-times-in-log.mjs: pass

Before, at the lock (1):
```
not met: the run log line: no milliseconds for 1-quick.sh; no milliseconds for 2-instant.sh; no milliseconds for 3-slow.sh; no milliseconds for 4-mid.sh; no milliseconds for the test command; the line: {"when":"2026-12-08T09:35:52.087Z","sprint":"s1","head":"d1770f0","lock":"d566fb795f19","result":"pass","failing":[],"found":[],"stuck":null,"state":"f5dba67f8475084eaead6f49c48e52304dc35e3c","note":""}
```
Now (0):
```
the run log line of onus verify holds the ms of each check (1-quick.sh 227, 2-instant.sh 16, 3-slow.sh 622, 4-mid.sh 426) and of the test command (312)
```

### 2-tokens-runs.mjs: pass

Before, at the lock (1):
```
Main-session calls after a sleep or a wait for CI: 0
Calls after a wait longer than the cache keeps (over 4 minutes): 0 calls, 0 cache-write tokens

Opened, each skill file and approach:
- skills/onus/SKILL.md: 0
- skills/onus/approaches/INDEX.md: 0
- skills/onus/approaches/investigate.md (approach): 0
- skills/onus/approaches/perf.md (approach): 0
- skills/onus/approaches/prototype.md (approach): 0
- skills/onus/approaches/refactor.md (approach): 0
- skills/onus/approaches/root-cause.md (approach): 0
- skills/onus/approaches/text-to-checks.md (approach): 0
- skills/onus/workflows/TEMPLATE.md: 0
- skills/onus/workflows/bugfix.md: 0
- skills/onus/workflows/examine.md: 0
- skills/onus/workflows/feature.md: 0
- skills/onus/workflows/sprint.md: 0
- skills/onus/writer.md: 0
- skills/petition/SKILL.md: 0
- skills/spec/SKILL.md: 0
```
Now (0):
```
onus tokens after 2 runs on 2 states: "Verify runs in the run log: 2; 3.2 s in all (1.6 s, 1.6 s)"; the slowest checks 3-slow.sh, 4-mid.sh, 1-quick.sh in that order
```

### 3-old-line.mjs: pass

Before, at the lock (1):
```
not met: the new run log line after an old one: no milliseconds for 1-quick.sh; no milliseconds for 2-instant.sh; no milliseconds for 3-slow.sh; no milliseconds for 4-mid.sh; no milliseconds for the test command
```
Now (0):
```
with an old run log line (no times): onus verify passes and keeps it, its new line has the times; onus tokens: "Verify runs in the run log: 2, 1 with times; 1.6 s in all (1.6 s)", the slowest checks in order
```

### 4-same-state.mjs: pass

Before, at the lock (1):
```
not met: the first onus verify wrote no new line with times: no milliseconds for 1-quick.sh; no milliseconds for 2-instant.sh; no milliseconds for 3-slow.sh; no milliseconds for 4-mid.sh; no milliseconds for the test command
```
Now (0):
```
with lines that hold times: the same state runs no check (also from an old line), a changed state runs them
```

### 5-tests-limits.mjs: pass

Before, at the lock (1):
```
not met: no test file under scripts/ differs from HEAD
```
Now (0):
```
scripts/onus-same.test.mjs, scripts/onus-tokens.test.mjs: 18 tests (base 13), all pass; scripts/onus.mjs 349 lines; no new skill, no new dependency
```
