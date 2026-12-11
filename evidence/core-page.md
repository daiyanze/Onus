# Evidence: core-page

**pass** · 5 of 5 checks pass · head e397f9c · plan 29e0818 · lock 94fefb56aaf5
2026-12-11T12:37:09.960Z · onus 0.24.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `04f3f7a7337fb82abe283a3b70d13dec9ecbf178`

Levels, stated by the author (no script sees if a check drives the real thing): 3 surface, 0 test, 2 structure.

Size: 188 lines added, 112 removed, 32 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: The skill `onus` becomes the core: one page for one session, with no subagent. (Check 4 sees the length, the commands and that no step is for an author or a writer; it cannot see that an agent follows the page well.)
- not verified: The full method moves to `skills/lead/` with the same text. (Check 1 sees the files and that each passes its form check; it does not compare the text.)
- not covered: The sprints whose checks hold the wording and the file places of the old method are retired with sprint lines in `acceptance/RETIRED.md`. (The CI step "Each locked check of each sprint still passes" shows it.)
- not covered: The tests pass. (`onus lock --tests "npm test"` runs them.)

## Request

> Plan `docs/plans/core-split.md`, "Changes", parts 1 and 2, and "Migration". The skill `onus` becomes the core: one page for one session, with no subagent: write the checks, `onus lock`, the plan commit, the work, `onus verify`, and `onus lock --void` for a wrong check. The full method (the lead, the author, the writer, the workflows, the approaches) moves to a new skill, `lead`, in `skills/lead/`, with the same text; `skills/onus/` keeps only `SKILL.md`. `onus workflow`, `onus lock --approach` and `onus examine` find the moved files. The Stop hook stops a turn that `/onus` or `/lead` started with no lock, and its message names the steps of the core, not a subagent. The plugin and the bench take `skills/lead`. The version is 0.24.0. `AGENTS.md`, `README.md` and `docs/reference.md` name the skill `lead`. `npm run check` and the tests pass. The sprints whose checks hold the wording and the file places of the old method are retired with sprint lines in `acceptance/RETIRED.md`.

## Project tests: pass

`npm test`

## Passed

### 1-files-moved.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/ holds SKILL.md, approaches, workflows, writer.md; wanted SKILL.md alone
```
Now (0):
```
skills/onus/ holds SKILL.md alone; skills/lead/ holds the method, its workflows and its approaches, and each passes its check.
```

### 2-commands-find-files.mjs: pass

Before, at the lock (1):
```
not met: no folder skills/lead
```
Now (0):
```
onus examine gives the author's brief, and onus lock --approach finds a shipped approach, after the move.
```

### 3-hook.mjs: pass

Before, at the lock (1):
```
not met: the hook's message for /onus names a subagent: You started /onus, and there is no lock on a branch onus/<sprint>. Do the steps of the skill onus in order: the branch, the author subagent, onus lock, the plan commit, the writer, onus verify. A small request is no reason to skip them: without the lock and onus verify, the work is not done. If a step cannot be done, report which and why.
```
Now (0):
```
The Stop hook stops once a turn that /onus or /lead started with no lock, and its message for /onus names no subagent.
```

### 4-core-page.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/SKILL.md does not name the skill lead
```
Now (0):
```
skills/onus/SKILL.md is the page of the core: 69 lines, lock, plan commit, verify and --void, no author or writer step.
```

### 5-distribution.mjs: pass

Before, at the lock (1):
```
not met: package.json: the version is 0.23.0, wanted 0.24.0
```
Now (0):
```
The version is 0.24.0, the bench's plugin takes skills/lead, and AGENTS.md, README.md and docs/reference.md name the skill lead.
```
