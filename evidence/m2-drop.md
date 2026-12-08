# Evidence: m2-drop

**pass** · 4 of 4 checks pass · head 512c878 · plan d3d7575 · lock b61396cebef8
2026-12-08T10:09:24.838Z · onus 0.21.0 · node v26.7.0 · runtime unknown · model unknown

Work state (git tree): `1931d2190eda127aa631d80bdf694abb48fa9b4c`

Levels, stated by the author (no script sees if a check drives the real thing): 2 surface, 1 test, 1 structure.

Size: 68 lines added, 13 removed, 3 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, item 4 (issue #354). Base branch: sprint/M2. (Context, not a behaviour; check 4 takes as its base the parent of the commit that first adds acceptance/m2-drop/LOCK.json, else HEAD.)
- not verified: `not-true`. / `no-check`: true, and no check can fail for it. / `out-of-request`. (Checks 1 and 2 see that the three words are taken and others refused; no check can judge whether an examiner picks the right word for a finding.)
- not verified: The workflow `examine` says: each finding that is not kept gets such a line. (Check 3 reads the command and the three words in examine.md; it cannot see an examiner follow it.)
- not verified: `examine.md` has 40 lines now, so the words take the place of other lines. (Check 3 sees 40 lines; it cannot judge which lines were taken out.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 4 sees at least 2 new passing tests that reach `drop` and the words, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines or fewer; `skills/onus/workflows/examine.md` stays at 40 lines. No new skill, no new dependency. (Checks 3 and 4 hold these as limits; they are true now, so they cannot make a check fail before the work.)

## Request

> Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, item 4 (issue #354). Base branch: sprint/M2.
> 
> 4. A finding that is not kept. `onus examine <sprint> --drop "<the finding in one line>" --why <word>` adds one line to `evidence/<sprint>/examine.md`. The words:
>    - `not-true`.
>    - `no-check`: true, and no check can fail for it.
>    - `out-of-request`.
>    The workflow `examine` says: each finding that is not kept gets such a line. `examine.md` has 40 lines now, so the words take the place of other lines.
> 
> Also:
> - `onus examine <sprint> --drop` three times, one for each word, gives three lines in `examine.md`. A word that is not one of the three is refused.
> - No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer; `skills/onus/workflows/examine.md` stays at 40 lines. No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-drop-lines.mjs: pass

Before, at the lock (1):
```
not met: onus examine s1 --drop "the lock refuses a check with a space in its name" --why not-true exits 1: onus: usage: onus examine <sprint> --base <ref> [--setup "<command>"]   the examiner is $ONUS_EXAMINER, else a subagent
```
Now (0):
```
onus examine --drop --why: one line for each of not-true, no-check, out-of-request, with the finding and the word; the old text of evidence/s1/examine.md kept; 3 lines from no file
```

### 2-word-refused.mjs: pass

Before, at the lock (1):
```
not met: onus examine s1 --drop "..." --why not-true exits 1: onus: usage: onus examine <sprint> --base <ref> [--setup "<command>"]   the examiner is $ONUS_EXAMINER, else a subagent
```
Now (0):
```
onus examine --drop: --why maybe and --why out-of-scope are refused (exit non-zero, evidence/s1/examine.md unchanged); --why not-true adds its line
```

### 3-workflow.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/workflows/examine.md does not give `onus examine <sprint> --drop`, `--why`, the word not-true, the word no-check, the word out-of-request
```
Now (0):
```
skills/onus/workflows/examine.md gives onus examine --drop --why with not-true, no-check, out-of-request, in 40 lines
```

### 4-tests-limits.mjs: pass

Before, at the lock (1):
```
not met: no test file under scripts/ differs from HEAD
```
Now (0):
```
scripts/onus-examine.test.mjs: 7 tests (base 5), all pass; scripts/onus.mjs 349 lines; no new skill, no new dependency
```
