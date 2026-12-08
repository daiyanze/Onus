# Coverage: m2-time

- not covered: Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, item 3 (issue #353). Base branch: sprint/M2. (Context, not a behaviour; check 5 takes as its base the parent of the commit that first adds acceptance/m2-time/LOCK.json, else HEAD.)
- not verified: `onus tokens` prints the count of runs, their seconds, and the three slowest checks. (Checks 2 and 3 find a line with "run", the count and seconds figures, and the check names in order; they cannot judge the words around them.)
- not verified: An old line of the run log has no times. `onus tokens` and `onus verify` must take such a line as it is. (Check 3 accepts a count of 2 runs or of 1 timed run: the request does not say if the old run is counted.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 5 sees at least 2 new passing tests that reach `tokens` and the run log, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency. (Check 5 holds these as limits; they are true now, so they cannot make it fail before the work.)
