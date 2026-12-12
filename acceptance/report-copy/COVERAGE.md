# Coverage: report-copy

- the checks skill, step 2: `onus report` copies the `test` and `none` lines of COVERAGE.md into the PR; no sentence asks the agent to copy them | check 1-checks-skill.mjs
- `onus report` copies the `test` and `none` lines under "What no check proves" (else "- none") | none: no project test runs it (npm test does not); the locked check acceptance/report/1-draft-pass.mjs holds it, and this sprint does not change the script
- the other rules of the checks skill stay | none: the check reads only step 2; the review of the PR reads the rest
- the English is clear and in ASD-STE100 style | none: a taste; the check holds only the key words
