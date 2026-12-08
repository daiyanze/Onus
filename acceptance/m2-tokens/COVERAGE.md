# Coverage: m2-tokens

- not covered: Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, items 1 and 2 (issue #352). Base branch: sprint/M2. (Context, not a behaviour; check 5 uses origin/sprint/M2 as its base.)
- not verified: `bench/lib/token-audit.mjs` has these numbers already. (Checks 3 and 4 see the numbers the fixture gives, not where the code takes them from.)
- not verified: With a transcript fixture that holds a lead, an author, a writer and one subagent whose role is not known: show the table. The total is the sum of the rows. The rework is below the table. The waits are below the table. (Checks 1 to 4 run this fixture and see each part; no single check shows the whole table as a picture.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 5 sees a passing test file with the row "Other subagents" and at least 4 new tests, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency. (Check 5 holds these as limits; they are true now, so they cannot make it fail before the work.)
