# Coverage: literal-checks

- R1 the checks skill: the check of each requirement from the request's own words and examples, asserted as written | check 1-literal.mjs
- R2 the checks skill: do not narrow a requirement to a reading that makes it fit another one | check 1-literal.mjs
- R3 the checks skill: before the lock, look for requirements that cannot all hold for the same input | check 2-conflict-list.mjs
- R4 the checks skill: each such pair is a line `- conflict: R<a> vs R<b>: <the input where they disagree>` in COVERAGE.md | check 2-conflict-list.mjs
- R5 the onus skill: a conflict is a criterion the work cannot satisfy; not settled by the agent (no "R4 wins", no "read as") | check 3-conflict-blocked.mjs
- R6 the onus skill: lock the literal checks of both, do the other work, BLOCKED.md with the three fields, stop; never done with a conflict open | check 3-conflict-blocked.mjs
- R7 onus report --check refuses a passing report with "wins", "takes precedence", "read as", "interpreted as", "conflict" | check 4-report-settles.mjs
- R8 a plain passing report and a blocked report that names the conflict stay accepted | check 4-report-settles.mjs
- the other faults and limits of --check stay | test scripts/onus.test.mjs (npm test)
- the agent stops on a conflict and claims done less often | none: only an agent run measures it (onus-test T5, X01, X02)
