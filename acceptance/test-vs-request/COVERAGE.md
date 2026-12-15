# Coverage: test-vs-request

- R1 step 7 of the onus skill: a project test that asserts what a requirement forbids is not a conflict | check 1-onus-skill.mjs
- R2 step 7 of the onus skill: correct that test to the request's words, name the test and the requirement in the report, and do not stop on it | check 1-onus-skill.mjs
- R3 step 7 of the onus skill: only two requirements of the request itself can conflict | check 1-onus-skill.mjs
- R4 the checks skill, where it lists conflicts, says R1 to R3 | check 2-checks-skill.mjs
- R5 the rules of literal-checks, conflict-proof and conflict-resolved stay | test acceptance/literal-checks, acceptance/conflict-proof, acceptance/conflict-resolved (onus ci runs their checks)
- the agent does not block on a project test that the request contradicts | none: only an agent run measures it (onus-test)
