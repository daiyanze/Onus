Sprint M3 of docs/plans/assurance-layer.md, revision 13, item 2 (issue #359). Base branch: sprint/M3.

M3.3: onus brief --sprint, the page of a sprint branch. Revision 13, item 2. One result line, one line for each request, the "Look at these" of each request joined, one "Next". It makes no line of its own.

Also:
- Build it as revision 13 says, in its part "Item 2: `onus brief --sprint`, the page of a sprint branch" (the requests the branch adds against the base, `--base <ref>`, `main` when not given; the worst form first: tamper, blocked, look first, safe to merge; a request with no page is worst of all). Read it in docs/plans/assurance-layer.md. It uses the page of one request that `onus brief <sprint>` makes already.
- The limits of item 1, steps 6 and 7 (5 lines a part, then `and N more: <path>`; a line of more than 100 characters cut, with a mark), hold for each part.
- In `--sprint`, the work-state test of item 1, step 5, is not made for each request: on a sprint branch each request was merged after its own `onus verify`, so its evidence is of an earlier work state, and `onus ci` on the sprint PR runs each check again. A fail or a missing evidence file still gives that request no page. Revision 13, item 2 gets a step that says so (lead, 2026-12-10).
- No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency.
