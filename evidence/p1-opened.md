# Evidence: p1-opened

**pass** · 1 of 1 checks pass · head 493cd90+changes · plan 1b88e93 · lock 0d44ba09ee19
2026-12-05T07:31:26.652Z · onus 0.10.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not verified: `onus tokens` prints the count of times each approach and each skill file was opened. (Check 1 counts `Read` calls in Claude Code transcripts on a fixture `skills/`. A skill loaded with the `Skill` tool, a file shown with `cat` in Bash, an approach of a project's own `.onus/approaches/`, and skill files installed outside the repository are not in the fixture.)
- not covered: Each new rule in a script has a test. (No check reads the project's tests for the new rule.)
- not covered: `npm run check` passes. (It passes before the work, so a check of it cannot fail now.)
- not covered: `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`. (Holds before the work: 360 lines today.)
- not covered: No new skill, no new dependency. (Holds before the work.)

## Request

> Sprint P1, part 3: the opened count (addition 9 of `docs/plans/assurance-layer.md`, section "Approaches").
> 
> - `onus tokens` prints the count of times each approach and each skill file was opened.
> 
> Rules for this work:
> - Each new rule in a script has a test. `npm run check` passes.
> - `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`.
> - No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-opened-count.mjs: pass

Before, at the lock (1):
```
not met: onus tokens printed no line that names skills/onus/SKILL.md (opened 2 times in the transcripts)
```
Now (0):
```
onus tokens prints, for each approach and each skill file of a fixture, the times agents opened it across the main session and two subagents: onus/SKILL.md 2, workflows/feature.md 1, approaches/INDEX.md 4, text-to-checks 3, and 0 for the approach slow-start and petition/SKILL.md that no agent opened
```
