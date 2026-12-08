# Evidence: m2-reference

**pass** · 1 of 1 checks pass · head bdb03e7 · plan 35a0447 · lock 5ab077ab5238
2026-12-08T10:21:09.457Z · onus 0.21.0 · node v26.7.0 · runtime unknown · model unknown

Work state (git tree): `e26669d8a5738cb5c317d8128cb69450c7287db6`

Levels, stated by the author (no script sees if a check drives the real thing): 1 surface, 0 test, 0 structure.

Size: 5 lines added, 0 removed, 1 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, item 5 (issue #352). Base branch: sprint/M2. (Context, not a behaviour.)
- not verified: 5. The reference says that a cloud session keeps no subagent transcript, so `onus tokens` gives only the lead there. (Check 1 runs `onus tokens` on a lead-only transcript and finds the words together in one paragraph of the reference; it cannot see a real cloud session, nor judge that the paragraph is true and clear.)
- not covered: No check runs the whole test command. (A rule on the checks; check 1 does not run it.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not covered: No new skill, no new dependency. (True now, so a check of it cannot fail before the work; the reviewer reads the diff of `skills/` and `package.json`.)

## Request

> Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, item 5 (issue #352). Base branch: sprint/M2.
> 
> 5. The reference says that a cloud session keeps no subagent transcript, so `onus tokens` gives only the lead there.
> 
> Also:
> - No check runs the whole test command. `npm run check`, `npm test` and `npm run test:bench` pass. No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-cloud-lead.mjs: pass

Before, at the lock (1):
```
not met: no paragraph or table row of docs/reference.md names a cloud session, `onus tokens`, the subagent transcripts and the lead together
```
Now (0):
```
onus tokens on a lead-only transcript gives one row (Writer, 2000 tokens) as the whole total, and docs/reference.md says a cloud session keeps no subagent transcript, so only the lead
```
