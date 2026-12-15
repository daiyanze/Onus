# Coverage: gate-modes

- `onus ci --mode observe` runs the gate, says what it would do, and exits 0 on fail and on tamper | check 1-modes.mjs
- `onus ci --mode off` runs nothing, says that the gate is off, and exits 0 | check 1-modes.mjs
- `onus ci --mode enforce` and no `--mode` exit as today (1 on fail) | check 1-modes.mjs
- a `--mode` value that is not off, observe or enforce is refused with words that name `--mode` | check 1-modes.mjs
- `onus ci` lists each commit of the pull request: `plan <sprint>`, `<sprint> <result>` for work after its plan commit, `none` for work that no sprint covers | check 2-commits.mjs
- a pull request with no sprint lists each of its commits as `none` | check 2-commits.mjs
- the gate workflow has a `mode` input (default enforce) that goes to `onus ci --mode`; README names the three modes | check 3-workflow.mjs
- no bypass after two blocks: a gate in enforce that fails still exits 1 on each run | check 1-modes.mjs
- the old behaviour of ci (sprints, tamper, require-sprint) stays | test scripts/onus-ci.test.mjs (npm test)
