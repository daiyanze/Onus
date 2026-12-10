# Coverage: m3-brief

The checks 1 to 8 make fixture repositories with `onus lock` and `onus verify`, then read the page of
`onus brief s1`. The checks 9 and 10 read this repository from the parent of the first commit that adds
acceptance/m3-brief/LOCK.json (else HEAD) to the last commit that touches evidence/m3-brief.md (else the work tree).

## What no check proves

- not covered: Sprint M3 of docs/plans/assurance-layer.md, revision 13, item 1 (issue #358). Base branch: sprint/M3. (Context, not a behaviour.)
- not verified: The page is made from facts only; no model writes a line. (The checks see that the page holds the facts of the fixture, not that the command starts no model. No script can check that a line of the page is plain, or that a pass line of a check says the behaviour.)
- not verified: Build it as revision 13 says, in its parts "Item 1: `onus brief <sprint>`, the page of one request" and "Where the writer records a choice". (Checks 1 to 8 hold the forms, parts, limits, cut and decided.md lines; the `Launch` line of `.onus/surface.md` in "Try it" is not checked: the plan fixes no form for that line.)
- not verified: A fail, no evidence file, or evidence of another work state: one line, no page, exit 1. (Check 7: the plan fixes no words for the line with no evidence file; the check takes a line that names evidence/s1.md or `onus verify s1`.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 10 sees at least 4 new passing tests that hold the four forms, "and N more" and the mark, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency. (Check 9 holds these as limits; they are true now, so only its other parts make it fail before the work.)
