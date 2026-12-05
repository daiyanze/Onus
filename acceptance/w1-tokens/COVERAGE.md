# Coverage of w1-tokens

- not verified: `onus tokens` prints a `Lead` row when it has tokens. (Check 3 sees a Lead row when the lead has 1500 tokens and none with no writer subagent; a lead with 0 tokens is not tried.)
- not verified: U2: the token roles, with tests for a transcript with a writer subagent and for one with none. (Check 4 sees that a file under bench/test names writer.md, that token-audit.test.mjs names lead, and that it passes; it cannot see that a test asserts each case, and the tests with no writer subagent were there before.)
- not covered: Each new rule in a script has a test.
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (Left to the test command of `onus lock`.)
- not covered: No new dependency.
- not covered: Each locked check of each earlier sprint must still pass.
- not covered: No change: `scripts/onus.mjs`.
