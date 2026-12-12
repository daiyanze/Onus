# Coverage: split

- skills/split/SKILL.md exists, model-invocable, `name: split`, a description that says when to use it (a requirement or issue larger than one sprint, a person asks to split work), about 80 lines | check 1-skill-file.mjs
- clarify: only open points that change the design, one message, at most 5 questions, each with a recommended answer; none: skip and write the assumptions | check 2-clarify.mjs
- split: one change a user can observe, accepted alone, about 300 changed lines; after and parallel for each sprint | check 3-split.mjs
- plan file `.onus/<epic>.md` outside acceptance/ with the reason; the requirement word for word, the answers or assumptions, the table sprint, after, parallel, status, PR; the six status values | check 4-plan-file.mjs
- branches: `sprint/<epic>` from the base holds the plan file; `onus/<sprint>` from `sprint/<epic>`, its PR to `sprint/<epic>`; one PR from `sprint/<epic>` to the base | check 5-branches.mjs
- each sprint: the `checks` skill (REQUEST.md, checks, COVERAGE.md), `onus lock <sprint> --confirm`, the caps flags; all lists in one message and stop; `--confirmed` for each, each plan commit, push before any work; a change for one sprint: delete its LOCK.json, lock again, show only that sprint | check 6-lock-confirm.mjs
- the skill does not do the work, opens no PR, ends when each sprint is locked, confirmed and pushed and the plan file says locked | check 7-ends.mjs
- README helper skills table, AGENTS.md skill list and the onus skill's step 2 or 4 name `split`; README and AGENTS.md count four helper skills | check 8-docs.mjs
- lock, verify, ci, void, guard and the hooks keep their behaviour (no script change) | test scripts/onus.test.mjs, scripts/onus-flow.test.mjs, scripts/onus-ci.test.mjs (npm test)
- a model follows the skill: one message, one confirmation, the right branches | none: the checks read the words of the skill; only a real run with a model shows the behaviour
- the skill's English is clear and in ASD-STE100 style | none: a taste; the checks hold only the key words
- a stub that lists the key words with no sense passes the checks | none: a skill is text; the review of the PR reads it
