# Coverage: risk-list

- `onus risks <sprint>` prints the items of acceptance/RISKS.md whose path glob matches a file of the work or whose /regex/ matches an added line, and no other item | check 1-fire.mjs
- it exits 1 while a fired item has no answer, with words that name the item; 0 when each has one | check 1-fire.mjs
- an answer is a line in acceptance/<sprint>/RISK-ANSWERS.md: `- <id>: check <file>` (a live check of the lock) or `- <id>: none: <why>`; a file that is not a live check, or none with no reason, is refused | check 2-answers.mjs
- RISK-ANSWERS.md after the plan commit is not tamper and not "not locked" | check 2-answers.mjs
- with `--base <ref>` the list comes from the base, so a pull request that edits RISKS.md does not change its own list | check 3-base.mjs
- with no acceptance/RISKS.md, `onus risks` says so and exits 0 | check 1-fire.mjs
- `onus verify` adds one info line with the fired and unanswered items and its result does not change (observe first) | check 4-verify.mjs
- README names `onus risks` and the RISKS.md line format; the onus skill tells the agent to run it before verify | check 5-docs.mjs
- the other commands do not change | test scripts/onus.test.mjs (npm test)
