# Coverage: report

- `onus report <sprint>` prints line 1 `## <sprint>: <result>` with the result of `onus verify` now, for pass and fail | check 1-draft-pass.mjs
- line 2: `<passed>/<total> checks · <runs> runs · <minutes> min`; runs as the caps count them (a state with no run yet is one more run); minutes from the plan commit | check 1-draft-pass.mjs
- pass and fail: What changed, What no check proves (the `test` and `none` lines of COVERAGE.md, copied; `- none` with no such line or no COVERAGE.md), Choices, Next, in this order, with the slots of the request | check 1-draft-pass.mjs
- `onus report` does not append to the run log and does not write BLOCKED.md | check 1-draft-pass.mjs, check 2-draft-stuck.mjs
- capped and blocked: Stuck at, Missing, Tried from BLOCKED.md (criterion, missing, tried) when it has them, else slots; then `Needs you: <one question or decision>` | check 2-draft-stuck.mjs
- capped before a verify writes BLOCKED.md: the stuck sections are slots | check 2-draft-stuck.mjs
- each voided check: one line `voided <file>: <reason>` under the facts; the facts count the live checks | check 3-voided.mjs
- `--check <file>` exits 0 on a filled report: pass and capped, 3 items, 120 characters, 80 CJK characters, blank lines between sections | check 4-check-ok.mjs
- `--check` exits 1 with one line for each fault: section missing, added, out of order; slot left; a free-text slot of two lines, over 120 characters, over 80 with CJK; a list over 3 items (Choices, Tried); over 15 agent lines; a heading, facts, voided or copied COVERAGE line that differs from `onus report` now | check 5-check-faults.mjs
- a report filled at one state fails `--check` after new work (the facts change) | check 5-check-faults.mjs
- the usage, the README command list and the onus skill's step 8 name `onus report` in one line each | check 6-docs.mjs
- `onus verify`, `onus ci`, the Stop hook, the caps and BLOCKED.md at a cap keep their behaviour | test scripts/onus.test.mjs, scripts/onus-flow.test.mjs, scripts/onus-ci.test.mjs (npm test)
- the agent writes short, plain words that a person reads in 30 seconds | none: a taste; the script checks only the shape and the length
- the minutes in the facts can differ from a cap reached by minutes at the same state (the facts take the time of the run that the run log has) | none: an edge of the clock; no check can hold the time still
