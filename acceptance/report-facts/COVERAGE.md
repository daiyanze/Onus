# Coverage: report-facts

- the facts line ends with ` · <n> file(s) +a -d`, work only (no acceptance/, .onus/), from the plan commit | check 1-draft-facts.mjs
- `What the checks prove:` after What changed for pass and fail: the last output line of each passing check, `- FAIL <file>` for each failing one | check 1-draft-facts.mjs
- `What the checks prove:` after Needs you for blocked and capped | check 1-draft-facts.mjs
- `--check` accepts a filled report with the new section and facts | check 3-body.mjs
- report and --check run no check again after a passing verify of the same work; a change of the work runs them | check 2-no-rerun.mjs
- `--body` prints the filled report and the verify report in a details block; with a fault, exit 1 and no body | check 3-body.mjs
- USAGE names --body | check 3-body.mjs
- a praise word in a slot is a fault that names it; What changed `none` is a fault | check 4-filler.mjs
- the old --check faults (sections, slots, lengths, items, agent lines, script lines) stay | test scripts/onus.test.mjs (npm test)
- the words of the slots are short and plain | none: a taste; --check limits only the length and the filler words
