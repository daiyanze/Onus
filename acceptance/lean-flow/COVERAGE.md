# Coverage: lean-flow

- the checks skill: a check only for new behaviour; an old behaviour with a project test is `test`, no check | check 1-fewer-checks.mjs
- the checks skill: the scratch implementation only for a value that you computed | check 1-fewer-checks.mjs
- the onus skill (Verify) and the auto worker prompt: single checks while working, `onus verify` once when they pass | check 2-verify-once.mjs
- the onus skill (Deliver), the ship skill and the auto skill: the PR body from `--check <file> --body` | check 3-body.mjs
- the facts, sections and limits of the report stay | test scripts/onus.test.mjs (npm test)
- shorter skill text | none: a length is not a behaviour; onus-test measures the tokens
- fewer checks and verify runs lower the cost | none: only an agent run measures it (onus-test L3)
