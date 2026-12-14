# Coverage: brief

- /brief skill: manual, pstack notice and LICENSE, short | check 1-skill-file.mjs
- interview rules: read first, [inferred], one question, restate, order of sections, terms as questions, counter, cap 10, 5-line summary, least sure item, --check, handoff, cheap | check 2-interview.mjs
- `onus brief <name>` writes the skeleton, does not overwrite | check 3-skeleton.mjs
- `--check` accepts a complete brief; a missing file is exit 1 | check 4-check-good.mjs
- `--check` refuses each gap with one named fault | check 5-check-faults.mjs
- `onus lock` refuses an incomplete BRIEF.md | check 6-lock-brief.mjs
- onus, checks, split, README, AGENTS and USAGE use or name the brief | check 7-links.mjs
- the old commands keep their behaviour | test scripts/*.test.mjs (npm test)
- one question in each message | none: a session is not visible to a script; the interview log shows it after
- the interview gives a better task than none | none: measured later with onus-test, in a separate PR
