# Evidence: m3-words

**pass** · 8 of 8 checks pass · head f8db6c4 · plan f332b80 · lock 12746bf029ce
2026-12-10T06:05:02.456Z · onus 0.22.0 · node v26.7.0 · runtime unknown · model unknown

Work state (git tree): `e4385fb5e3db845a61b95697b3dbab78e16d1d75`

Levels, stated by the author (no script sees if a check drives the real thing): 0 surface, 0 test, 8 structure.
Each check is a structure check: no check drives the real surface or runs a behaviour test.

Size: 21 lines added, 13 removed, 3 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Sprint M3 of docs/plans/assurance-layer.md, revision 13, items 3 and 4 (issue #360). Base branch: sprint/M3. (Context; no check sees the base of the PR.)
- not verified: The author's brief: the line that a check prints when it passes says the behaviour, in one plain sentence. (Check 5 sees these words in the brief by a loose match. No script can check that a line is plain, or that a pass line says the behaviour; this holds for the pass lines of these checks too.)
- not covered: No script can check that a line is plain: say so under "what no check proves". (This file says so, in the line above; no check reads this file.)
- not verified: The writer puts the page of the request first in the PR body; the lead puts the page of the sprint first in the sprint PR. (Checks 1 and 4 read the words of writer.md and workflows/sprint.md, not a real PR body.)
- not verified: The writer records each choice in `evidence/<sprint>/decided.md` and commits it with the evidence; the count of choices in its report is the count of lines there. (Checks 2 and 3 read the words of writer.md. Check 2 sees that writer.md shows the field mark " | " and names a reason, not the full form `- <path>:<line> | <the choice> | <the reason>`. No check sees a real writer do it.)
- not verified: `SKILL.md` stays at 80 lines, `writer.md` at 40; sprint.md stays at 40 lines. No new skill, no new dependency. (Checks 1 to 6 hold these limits; they are true now, so they do not make a check fail before the work. Check 6 sees no change outside the three skill files, acceptance/m3-words/ and evidence/, so no new skill folder and no change to package.json.)
- not verified: `npm run check` passes. (Check 6 runs `node scripts/check-agent-files.mjs --skills skills`, its first part, not `scripts/check-version.mjs`.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)

Findings: 2 kept as checks, 0 dropped (the check passed)

## Request

> Sprint M3 of docs/plans/assurance-layer.md, revision 13, items 3 and 4 (issue #360). Base branch: sprint/M3.
> 
> M3.4: the words of the writer, the lead and the author's brief. Revision 13, items 3 and 4. The writer puts the page of the request first in the PR body; the lead puts the page of the sprint first in the sprint PR. The author's brief: the line that a check prints when it passes says the behaviour, in one plain sentence. No script can check that a line is plain: say so under "what no check proves". `SKILL.md` stays at 80 lines, `writer.md` at 40.
> 
> Also:
> - Build it as revision 13 says, in its parts "Item 3: the words of the writer and the lead", "Where the writer records a choice" and "Item 4: the author's brief". Read them in docs/plans/assurance-layer.md. The writer records each choice in `evidence/<sprint>/decided.md` and commits it with the evidence; the count of choices in its report is the count of lines there.
> - The files: `skills/onus/writer.md` (the writer), `skills/onus/workflows/sprint.md` (the lead's sprint PR, which stays at 40 lines), `skills/onus/SKILL.md` (the author's brief).
> - `npm run check` passes. No check runs the whole test command. No new skill, no new dependency.

## Project tests: pass

`npm run check`

## Passed

### 1-writer-page.mjs: pass

Before, at the lock (1):
```
not met: no unit of skills/onus/writer.md says the PR body starts with the output of onus brief <sprint>; the closest lacks: `onus brief <sprint>` (the page of the request)
```
Now (0):
```
The writer's brief (36 lines) tells the writer to start the PR body with the page of the request from onus brief <sprint>: "4. Deliver. Push and open a PR to the base branch. The PR body starts with the page of the request, ..."
```

### 2-writer-decided.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/writer.md does not name evidence/<sprint>/decided.md: the writer does not know where to record a choice
```
Now (0):
```
The writer's brief (36 lines) tells the writer to record each choice and its reason, one line each, in evidence/<sprint>/decided.md and commit it with the evidence: "3. Verify. Commit the work, then run onus verify <sprint>. Fix what did not pass and run it again, u..."
```

### 3-writer-count.mjs: pass

Before, at the lock (1):
```
not met: no unit of skills/onus/writer.md says the count of choices in the report is the count of lines in decided.md; the closest lacks: is the count of lines; in decided.md
```
Now (0):
```
The writer's brief (36 lines) says the count of choices in its report is the count of lines in decided.md: "5. Report. Report to the lead 3 lines at most, and nothing else: the last line of onus verify, the P..."
```

### 4-sprint-page.mjs: pass

Before, at the lock (1):
```
not met: no unit of skills/onus/workflows/sprint.md says the sprint PR body starts with the output of onus brief --sprint, then the note; the closest lacks: `onus brief --sprint` (the page of the sprint); comes first
```
Now (0):
```
The sprint workflow (40 lines) tells the lead to start the sprint PR body with the page of the sprint from onus brief --sprint, then the note: "6. Open one PR, sprint/<name> into the default branch. Its body starts with the page of the sprint, ..."
```

### 5-brief-pass-line.mjs: pass

Before, at the lock (1):
```
not met: no item of the author's brief in skills/onus/SKILL.md says the pass line says the behaviour in one plain sentence; the closest lacks: says the behaviour; plain; one sentence
```
Now (0):
```
The author's brief in skills/onus/SKILL.md (80 lines) says the line a check prints when it passes says the behaviour in one plain sentence: "- A check runs from the root of the repository; it does not run the whole test command (--tests does..."
```

### 6-limits-scope.mjs: pass

Before, at the lock (1):
```
not met: the sprint (since HEAD) does not change skills/onus/SKILL.md, skills/onus/writer.md, skills/onus/workflows/sprint.md
```
Now (0):
```
The sprint changes only the three skill files, its acceptance folder and evidence; SKILL.md has 80 lines, writer.md 36, the 5 workflow files 40 or fewer each, and the skills pass the form check.
```

### 7-decided-form.mjs: pass

Before, at the lock (1):
```
not met: evidence/m3-plan/decided.md line 4 has 6 fields: onus brief shows each as "not in the form" in "Look at these"
```
Now (0):
```
Each of the 36 choices in the decided.md files of sprint M3 has three fields, so no page shows one as "not in the form".
```

### 8-writer-no-bar.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/writer.md does not tell the writer that a field of a decided.md line holds no " | "
```
Now (0):
```
The writer's brief says a field of a decided.md line holds no " | ": "A field holds no ` | `:"
```
