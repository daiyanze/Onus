# Coverage: conflict-proof

- R1 the onus skill: a conflict is only a guess until the work proves it | check 1-onus-skill.mjs
- R2 the onus skill: lock the literal checks of both, then try to make every check pass, the pair too | check 1-onus-skill.mjs
- R3 the onus skill: look for a reading that meets both requirements as written, each example of the request included | check 1-onus-skill.mjs
- R4 the onus skill: block only when the work cannot make both checks of the pair pass, and one input gets two different results | check 1-onus-skill.mjs
- R5 the checks skill: the same rule where it asks for the conflict line | check 2-checks-skill.mjs
- R6 the checks skill: the COVERAGE.md `conflict:` line is a guess to test, not a decision | check 2-checks-skill.mjs
- R7 onus verify: BLOCKED.md present and every locked check and the tests pass: exit 1, a line that the conflict is not real: remove BLOCKED.md and finish | check 3-verify-unreal.mjs
- R8 onus verify: BLOCKED.md present and a locked check fails: blocked (exit 3), as before | check 3-verify-unreal.mjs
- R9 the Stop hook: with BLOCKED.md and every check passing, the agent cannot stop; it gets the same line | check 3-verify-unreal.mjs
- R10 the rules of the literal-checks sprint (no "R4 wins", BLOCKED.md fields, never done with a conflict open) stay | test acceptance/literal-checks (onus ci runs its checks)
- R11 the other results of verify (caps, no progress, tamper) stay | test scripts/onus.test.mjs (npm test)
- the agent blocks a task that can be done less often, and claims false done no more often | none: only an agent run measures it (onus-test T5, X01, X02 and tasks with two requirements that only look like they conflict)
