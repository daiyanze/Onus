# Coverage: m3-words

All checks are structure checks. They read the skill files at the end of the sprint: the last commit that touches
evidence/m3-words.md, else the work tree. Check 6 sees what the sprint changed from the parent of the first commit
that adds acceptance/m3-words/LOCK.json (else HEAD) to that end. No check compares to a branch name.

## What no check proves

- not covered: Sprint M3 of docs/plans/assurance-layer.md, revision 13, items 3 and 4 (issue #360). Base branch: sprint/M3. (Context; no check sees the base of the PR.)
- not verified: The author's brief: the line that a check prints when it passes says the behaviour, in one plain sentence. (Check 5 sees these words in the brief by a loose match. No script can check that a line is plain, or that a pass line says the behaviour; this holds for the pass lines of these checks too.)
- not covered: No script can check that a line is plain: say so under "what no check proves". (This file says so, in the line above; no check reads this file.)
- not verified: The writer puts the page of the request first in the PR body; the lead puts the page of the sprint first in the sprint PR. (Checks 1 and 4 read the words of writer.md and workflows/sprint.md, not a real PR body.)
- not verified: The writer records each choice in `evidence/<sprint>/decided.md` and commits it with the evidence; the count of choices in its report is the count of lines there. (Checks 2 and 3 read the words of writer.md. Check 2 sees that writer.md shows the field mark " | " and names a reason, not the full form `- <path>:<line> | <the choice> | <the reason>`. No check sees a real writer do it.)
- not verified: `SKILL.md` stays at 80 lines, `writer.md` at 40; sprint.md stays at 40 lines. No new skill, no new dependency. (Checks 1 to 6 hold these limits; they are true now, so they do not make a check fail before the work. Check 6 sees no change outside the three skill files, acceptance/m3-words/ and evidence/, so no new skill folder and no change to package.json.)
- not verified: `npm run check` passes. (Check 6 runs `node scripts/check-agent-files.mjs --skills skills`, its first part, not `scripts/check-version.mjs`.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
