# Coverage: named-input

- R1 the checks skill, in the paragraph of a pair that the request decides: a requirement that names an input (a request, a flag, a value) decides that input over one that covers it only in general words ('every', 'all', 'any'): the request asked for that exception | check 1-checks-skill.mjs
- R2 the same paragraph: write it as a `resolved:` line in COVERAGE.md that quotes the named input, and follow the specific requirement | check 1-checks-skill.mjs
- R3 the same paragraph: it is still a conflict when both requirements name the same input, or both cover it only in general words | check 1-checks-skill.mjs
- R4 step 7 of the onus skill says R1 and R2 in one sentence | check 2-onus-skill.mjs
- R5 the rules of literal-checks, conflict-proof, conflict-resolved and test-vs-request stay | test acceptance/literal-checks, acceptance/conflict-proof, acceptance/conflict-resolved, acceptance/test-vs-request (onus ci runs their checks)
- the agent does not block on a named input that a general requirement covers (onus-test F08) | none: only an agent run measures it (onus-test)
