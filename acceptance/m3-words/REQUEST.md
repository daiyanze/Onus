Sprint M3 of docs/plans/assurance-layer.md, revision 13, items 3 and 4 (issue #360). Base branch: sprint/M3.

M3.4: the words of the writer, the lead and the author's brief. Revision 13, items 3 and 4. The writer puts the page of the request first in the PR body; the lead puts the page of the sprint first in the sprint PR. The author's brief: the line that a check prints when it passes says the behaviour, in one plain sentence. No script can check that a line is plain: say so under "what no check proves". `SKILL.md` stays at 80 lines, `writer.md` at 40.

Also:
- Build it as revision 13 says, in its parts "Item 3: the words of the writer and the lead", "Where the writer records a choice" and "Item 4: the author's brief". Read them in docs/plans/assurance-layer.md. The writer records each choice in `evidence/<sprint>/decided.md` and commits it with the evidence; the count of choices in its report is the count of lines there.
- The files: `skills/onus/writer.md` (the writer), `skills/onus/workflows/sprint.md` (the lead's sprint PR, which stays at 40 lines), `skills/onus/SKILL.md` (the author's brief).
- `npm run check` passes. No check runs the whole test command. No new skill, no new dependency.
