Sprint M3 of docs/plans/assurance-layer.md, revision 13, item 1 (issue #358). Base branch: sprint/M3.

M3.2: onus brief <sprint>, the page of one request. Revision 13, item 1. The page is made from facts only; no model writes a line. Parts in this order: the result and the action (four forms: passed, safe to merge; passed, look at N things first; blocked, the owner decides; tamper, do not merge), "What changed", "Look at these", "Decided for you", "Next" and "Try it". Each part has 5 lines at most, then "and N more" with the path of the evidence file. A line of more than 100 characters is cut, with a mark. Show the four forms in a fixture repository.

Also:
- Build it as revision 13 says, in its parts "Item 1: `onus brief <sprint>`, the page of one request" and "Where the writer records a choice" (`evidence/<sprint>/decided.md`, one line `- <path>:<line> | <the choice> | <the reason>`). Read them in docs/plans/assurance-layer.md.
- A fail, no evidence file, or evidence of another work state: one line, no page, exit 1.
- No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency.
