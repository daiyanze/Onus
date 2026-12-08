Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, items 1 and 2 (issue #352). Base branch: sprint/M2.

1. `onus tokens`. Each row gets the raw tokens and the count of model calls, beside the weighted tokens. A row "Other subagents" holds each subagent whose role is not known, and the total holds that row. The rework is a line below the table, with no share.
2. The waits. Below the table: the count of the lead's calls that follow a `sleep` or a wait for CI, and the count of calls after a wait that is longer than the cache keeps, with their cache-write tokens. `bench/lib/token-audit.mjs` has these numbers already.

Also:
- With a transcript fixture that holds a lead, an author, a writer and one subagent whose role is not known: show the table. The total is the sum of the rows. The rework is below the table. The waits are below the table.
- No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency.
