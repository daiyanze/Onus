# Coverage: m2-reference

- not covered: Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, item 5 (issue #352). Base branch: sprint/M2. (Context, not a behaviour.)
- not verified: 5. The reference says that a cloud session keeps no subagent transcript, so `onus tokens` gives only the lead there. (Check 1 runs `onus tokens` on a lead-only transcript and finds the words together in one paragraph of the reference; it cannot see a real cloud session, nor judge that the paragraph is true and clear.)
- not covered: No check runs the whole test command. (A rule on the checks; check 1 does not run it.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not covered: No new skill, no new dependency. (True now, so a check of it cannot fail before the work; the reviewer reads the diff of `skills/` and `package.json`.)
