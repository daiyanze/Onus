# Coverage: m2-drop

- not covered: Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, item 4 (issue #354). Base branch: sprint/M2. (Context, not a behaviour; check 4 takes as its base the parent of the commit that first adds acceptance/m2-drop/LOCK.json, else HEAD.)
- not verified: `not-true`. / `no-check`: true, and no check can fail for it. / `out-of-request`. (Checks 1 and 2 see that the three words are taken and others refused; no check can judge whether an examiner picks the right word for a finding.)
- not verified: The workflow `examine` says: each finding that is not kept gets such a line. (Check 3 reads the command and the three words in examine.md; it cannot see an examiner follow it.)
- not verified: `examine.md` has 40 lines now, so the words take the place of other lines. (Check 3 sees 40 lines; it cannot judge which lines were taken out.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 4 sees at least 2 new passing tests that reach `drop` and the words, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines or fewer; `skills/onus/workflows/examine.md` stays at 40 lines. No new skill, no new dependency. (Checks 3 and 4 hold these as limits; they are true now, so they cannot make a check fail before the work.)
