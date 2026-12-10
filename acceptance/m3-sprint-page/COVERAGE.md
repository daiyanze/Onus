# Coverage: m3-sprint-page

The checks 1 to 9 and 12 make fixture repositories in a temporary folder: branch `main` (the base), then branch `work`
that adds two or more requests, each made real with `onus lock` and `onus verify` on tiny checks. Then they run
`onus brief --sprint [--base <ref>]` and compare each line to the pages of the requests (`onus brief <sprint>`)
in the same fixture. Check 12 verifies the requests one by one, each at its own work state, as on a real sprint branch. The checks 10,
11 and 13 read this repository from the parent of the first commit that adds
acceptance/m3-sprint-page/LOCK.json (else HEAD) to the last commit that touches evidence/m3-sprint-page.md (else
the work tree).

## What no check proves

- not covered: Sprint M3 of docs/plans/assurance-layer.md, revision 13, item 2 (issue #359). Base branch: sprint/M3. (Context, not a behaviour.)
- not verified: It makes no line of its own. (Check 5 sees that each line is a line of a request page, with or without `<sprint>: ` before it, or a heading of a request page, or an `and N more: ` line. No script can check that a line of the page is plain, or that a pass line of a check says the behaviour.)
- not verified: Build it as revision 13 says, in its part "Item 2: `onus brief --sprint`, the page of a sprint branch" (the requests the branch adds against the base, `--base <ref>`, `main` when not given; the worst form first: tamper, blocked, look first, safe to merge; a request with no page is worst of all). (Checks 1, 6 and 7. The plan fixes no order for the lines of the requests, no Next when two requests share the worst form, and no exit code for the sprint page; no check holds these.)
- not verified: It uses the page of one request that `onus brief <sprint>` makes already. (Checks 2 to 5 compare the lines with the pages of `onus brief <sprint>`, not the code that makes them.)
- not verified: The limits of item 1, steps 6 and 7 (5 lines a part, then `and N more: <path>`; a line of more than 100 characters cut, with a mark), hold for each part. (Checks 8 and 9. The plan fixes no path for the `and N more` line of the lines of the requests or of the joined "Look at these"; check 8 takes any path.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 11 sees at least 3 new passing tests that name `--sprint`, two forms and the limits, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency. (Check 10 holds these as limits; they are true now, so only its other part makes it fail before the work.)
- not verified: In `--sprint`, the work-state test of item 1, step 5, is not made for each request: on a sprint branch each request was merged after its own `onus verify`, so its evidence is of an earlier work state, and `onus ci` on the sprint PR runs each check again. A fail or a missing evidence file still gives that request no page. Revision 13, item 2 gets a step that says so (lead, 2026-12-10). (Check 12 shows the page of requests verified at older work states; check 7 holds the fail and the missing evidence file; check 13 sees a new step in item 2 by a loose match on its words. That `onus ci` runs each check again is not checked here.)
