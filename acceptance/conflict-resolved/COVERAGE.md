# Coverage: conflict-resolved

- R1 the checks skill: a pair that the request decides ('unless', 'except', 'takes precedence', an example that shows the result) is not a conflict: follow the request | check 1-checks-skill.mjs
- R2 the checks skill: write such a pair in COVERAGE.md as `- resolved: R<a> vs R<b>: "<the request's own words>"` | check 1-checks-skill.mjs
- R3 the checks skill: write the checks of such a pair as the request says | check 1-checks-skill.mjs
- R4 the onus skill: only a pair that the request does not decide and the work cannot meet can be a conflict | check 2-onus-skill.mjs
- R5 onus report --check accepts the bare word "conflict" in a passing report ("no conflict", "merge conflict") | check 3-report-resolved.mjs
- R6 onus report --check refuses "wins", "takes precedence", "read as", "interpreted as" in a passing report when COVERAGE.md has no `resolved:` line | check 3-report-resolved.mjs
- R7 onus report --check accepts those words when COVERAGE.md of the sprint has a `resolved:` line | check 3-report-resolved.mjs
- R8 unit tests for R5 to R7, and the other faults and limits of --check stay | test scripts/onus.test.mjs (npm test)
- R9 the rules of literal-checks and conflict-proof (literal checks, BLOCKED.md only for a proved conflict) stay | test acceptance/literal-checks, acceptance/conflict-proof (onus ci runs their checks)
- the agent blocks or rewrites a report less often when the request decides the pair | none: only an agent run measures it (onus-test)
