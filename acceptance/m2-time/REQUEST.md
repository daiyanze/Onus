Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, item 3 (issue #353). Base branch: sprint/M2.

3. The time of a check. Each line that `onus verify` writes in the run log holds the milliseconds of each check and of the test command. `onus tokens` prints the count of runs, their seconds, and the three slowest checks.

Also:
- An old line of the run log has no times. `onus tokens` and `onus verify` must take such a line as it is. The rule of the same state (revision 12, B.3) must hold with the new lines.
- In a fixture repository: two runs of `onus verify` on two states, then `onus tokens`: the count of runs, their seconds and the slowest checks.
- No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency.
