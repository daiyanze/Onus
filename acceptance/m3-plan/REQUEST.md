Sprint M3 of docs/plans/assurance-layer.md: the page for the reader (issue #357). Base branch: sprint/M3.

M3.1: plan revision 13, the page for the reader. Write revision 13 of `docs/plans/assurance-layer.md`, as the first PR of sprint M3. It takes the place of "Sprint R" (owner, chat, 2026-12-06 and 2026-12-07). Say where the writer records a choice so that a script can read it (part "Decided for you").

Revision 13 holds four items, as the issues of the next requests of the sprint say:

#358 M3.2: onus brief <sprint>, the page of one request
Revision 13, item 1. The page is made from facts only; no model writes a line. Parts in this order: the result and the action (four forms: passed, safe to merge; passed, look at N things first; blocked, the owner decides; tamper, do not merge), "What changed", "Look at these", "Decided for you", "Next" and "Try it". Each part has 5 lines at most, then "and N more" with the path of the evidence file. A line of more than 100 characters is cut, with a mark. Show the four forms in a fixture repository. Base: `sprint/M3`.


#359 M3.3: onus brief --sprint, the page of a sprint branch
Revision 13, item 2. One result line, one line for each request, the "Look at these" of each request joined, one "Next". It makes no line of its own. Base: `sprint/M3`.


#360 M3.4: the words of the writer, the lead and the author's brief
Revision 13, items 3 and 4. The writer puts the page of the request first in the PR body; the lead puts the page of the sprint first in the sprint PR. The author's brief: the line that a check prints when it passes says the behaviour, in one plain sentence. No script can check that a line is plain: say so under "what no check proves". `SKILL.md` stays at 80 lines, `writer.md` at 40. Base: `sprint/M3`.


Also:
- Revision 13 is a new part at the end of the plan, after revision 12, headed `## Revision 13 (owner, chat, ...)` like the others. It has items 1 to 4 as above, with the four forms of the result, the six parts of the page in their order, the limit of 5 lines a part with "and N more" and the path of the evidence file, and the cut at 100 characters with a mark.
- It says where the writer records each choice and its reason, in a file in the repository that a script can read (not only the PR body), and the form of one line there, so that `onus brief` makes "Decided for you" from it.
- It says what no check proves: that a line of the page is plain.
- The limits stay as revision 12, part E says. No new skill, no new dependency.
- Besides `acceptance/m3-plan/` and `evidence/`, only `docs/plans/assurance-layer.md` changes. No check runs the whole test command. `npm run check` passes.
