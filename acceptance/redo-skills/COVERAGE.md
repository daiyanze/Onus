# Coverage: redo-skills

- the onus skill, step "Confirm": for a change the person asks for, correct the checks and run `onus lock <sprint> --redo`; no sentence says to delete LOCK.json | check 1-onus-skill.mjs
- the split skill, "A change asked for one sprint": `onus lock <sprint> --redo` with `--confirm`, only that sprint is shown again, the others keep their answer; no sentence says to delete LOCK.json | check 2-split-skill.mjs
- the other rules of the onus and split skills stay | test scripts/onus.test.mjs, scripts/onus-flow.test.mjs, scripts/onus-ci.test.mjs (npm test); the locked checks of acceptance/split/ (except 6-lock-confirm.mjs)
- acceptance/split/6-lock-confirm.mjs needs "delete ... LOCK.json" in the split skill; this request removes those words, so the owner retires that check in acceptance/RETIRED.md | none: the owner retires a check, not the agent
- an adopting project: the agent locks again with `--redo` and deletes no file | none: the checks read the words of the skills; only a real run with a model shows the behaviour
- the English is clear and in ASD-STE100 style | none: a taste; the checks hold only the key words
