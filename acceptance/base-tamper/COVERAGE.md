# Coverage: base-tamper

- not covered: The owner, in chat (2026-12-09): fix the tamper rule of the gate after the merge of sprint M2 ("好，合并后修"). Base branch: main. (Context. Check 5 takes as its base the parent of the commit that first adds acceptance/base-tamper/LOCK.json, else HEAD.)
- not verified: Found on PR #388: `onus ci` gave `tamper` for each of the 5 M2 sprints, with `test file deleted: bench/...` (8 files). Sprint `bench-cut` on `main` deleted those files; they came into `sprint/M2` with a merge of `main`, after each M2 plan commit. No M2 commit deleted them. (Checks 1 and 2 copy this case in a fixture repository with one test file and two sprints, not PR #388 itself.)
- not verified: It came from the base branch when the base ref (`--base` of `onus ci`, or `--base` of `onus verify`) has the same content for that file as the head (for a deleted file: the base does not have it either), and the plan commit does not. (Checks 1 to 4 see a deletion and a test mark that the base has, and a deletion and a test mark that it does not; no check sees a test file that the base changed in another way than the head.)
- not verified: Without a base, the rule is as before. (Check 4 sees `onus verify` with no base still say tamper for the merged deletion and test mark; that is true now, so this part cannot fail before the work.)
- not verified: A test file that the sprint's own work deleted, while the base still has it, stays tamper. (Check 3 holds it; it is true now, and check 3 fails now only on its other part.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 5 sees at least 2 new passing tests with a merge, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines. No new skill, no new dependency. (Check 5 holds these as limits; they are true now, so they cannot make a check fail before the work.)
