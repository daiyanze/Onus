# Coverage: m2-retired

- not covered: The owner, in chat (2026-12-09), on sprint M2: "批准那 4 条退役，让 onus ci 读 RETIRED.md" (approve the 4 retirements, and make `onus ci` read RETIRED.md). Base branch: sprint/M2. (Context; no check reads which 4 lines the owner approved. Check 3 takes as its base the parent of the commit that first adds acceptance/m2-retired/LOCK.json, else HEAD.)
- not verified: With no `RETIRED.md`, `onus ci` is as before. (Checks 1 and 2 see a broken check fail with no `RETIRED.md`; that is true now, so it is a part of checks that fail for other reasons, and it covers one case, not every behaviour of `onus ci`.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 3 sees at least 2 new passing tests that reach `RETIRED.md`, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines. No new skill, no new dependency. (Check 3 holds these as limits; they are true now, so they cannot make a check fail before the work.)
