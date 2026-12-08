# Evidence: m2-tokens

**pass** · 5 of 5 checks pass · head 587464f · plan ba1a11a · lock 402b5fde9383
2026-12-08T09:24:51.085Z · onus 0.21.0 · node v26.7.0 · runtime unknown · model unknown

Work state (git tree): `661be7e9a9a80a5baa24dd34c8dd63be4847c043`

Levels, stated by the author (no script sees if a check drives the real thing): 4 surface, 1 test, 0 structure.

Size: 93 lines added, 15 removed, 3 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, items 1 and 2 (issue #352). Base branch: sprint/M2. (Context, not a behaviour; check 5 uses origin/sprint/M2 as its base.)
- not verified: `bench/lib/token-audit.mjs` has these numbers already. (Checks 3 and 4 see the numbers the fixture gives, not where the code takes them from.)
- not verified: With a transcript fixture that holds a lead, an author, a writer and one subagent whose role is not known: show the table. The total is the sum of the rows. The rework is below the table. The waits are below the table. (Checks 1 to 4 run this fixture and see each part; no single check shows the whole table as a picture.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 5 sees a passing test file with the row "Other subagents" and at least 4 new tests, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency. (Check 5 holds these as limits; they are true now, so they cannot make it fail before the work.)

## Request

> Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, items 1 and 2 (issue #352). Base branch: sprint/M2.
> 
> 1. `onus tokens`. Each row gets the raw tokens and the count of model calls, beside the weighted tokens. A row "Other subagents" holds each subagent whose role is not known, and the total holds that row. The rework is a line below the table, with no share.
> 2. The waits. Below the table: the count of the lead's calls that follow a `sleep` or a wait for CI, and the count of calls after a wait that is longer than the cache keeps, with their cache-write tokens. `bench/lib/token-audit.mjs` has these numbers already.
> 
> Also:
> - With a transcript fixture that holds a lead, an author, a writer and one subagent whose role is not known: show the table. The total is the sum of the rows. The rework is below the table. The waits are below the table.
> - No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-raw-and-calls.mjs: pass

Before, at the lock (1):
```
not met: row Lead: wanted the weighted tokens 9100, the raw tokens 8300 and the model calls 4, each in a cell; got | Lead | 9100 | 28% | the branch, the lock, the writer's start and verify |
```
Now (0):
```
onus tokens: Lead 9100/8300/4, Author 6600/4600/2, Writer 17200/15300/5 (weighted/raw/calls), as the fixture transcripts give
```

### 2-other-subagents.mjs: pass

Before, at the lock (1):
```
not met: the table has no row "Other subagents"; its rows: Lead, Writer, Author, Cross-examination, Gate, Rework (in the writer's tokens)
```
Now (0):
```
onus tokens: Other subagents 2000/1600/2, Total 34900/29800/13 (weighted/raw/calls) is the sum of the rows; Writer share 49%
```

### 3-rework-below.mjs: pass

Before, at the lock (1):
```
not met: the rework is still a row of the table: | Rework (in the writer's tokens) | 5200 | 16% | the fixes after the first failed fix |
```
Now (0):
```
onus tokens: the rework is a line below the table, 5200 tokens, no share: "Rework (in the writer's tokens): 5200 weighted tokens after the first failed fix"
```

### 4-waits.mjs: pass

Before, at the lock (1):
```
not met: no line below the table gives the 3 lead calls after a sleep or a wait for CI; lines below: ["Opened, each skill file and approach:"]
```
Now (0):
```
onus tokens: below the table, "Lead calls after a sleep or a wait for CI: 3" and "Calls after a wait longer than the cache keeps (over 4 minutes): 2 calls, 6000 cache-write tokens"
```

### 5-rules-tested.mjs: pass

Before, at the lock (1):
```
not met: no test file under scripts/ tests the row "Other subagents" of onus tokens
```
Now (0):
```
scripts/onus-tokens.test.mjs: 6 tests (base 2) with the row "Other subagents", all pass; scripts/onus.mjs 349 lines; no new skill, no new dependency
```
