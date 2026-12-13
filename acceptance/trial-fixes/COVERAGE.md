# Coverage: trial-fixes

- files under `.onus/` before the plan commit are not work: `onus ci --base <base>` and `onus verify --base <base>` pass for an epic with one sprint | check 1-plan-file-before.mjs
- a file outside `.onus/` before the plan commit (also `.onusrc`) is still work before the plan commit | check 1-plan-file-before.mjs
- a plan commit that holds `.onus/<epic>.md` holds no work; one that holds another file outside `acceptance/` is still tamper | check 2-plan-file-in-plan.mjs
- `onus ci --base` and `onus verify --base` with a ref that does not exist: not found, with `git fetch`, not "no common commit", no pass; a base that exists still works | check 3-base-not-found.mjs
- a base that exists with no common commit still says "no common commit" | test scripts/onus-ci.test.mjs
- `onus report`: the facts line says `1 run` after one run, `2 runs` after two | check 4-report-one-run.mjs
- `onus report --check` counts the length of each Choices and Tried item on its own (120 characters, 80 with CJK) | test scripts/onus.test.mjs (this holds before the work, so a check would be refused)
- the onus skill, step 6: a sprint of an epic runs `onus ci --base origin/sprint/<epic>`, fetched first, not the base branch | check 5-onus-skill.mjs
- the onus skill, step 7: a locked check of an earlier sprint that the work makes fail for a good reason is voided with `--replace` in that sprint; `acceptance/<that sprint>/` is committed alone | check 5-onus-skill.mjs
- the split skill: one git worktree for each sprint with `git worktree add <path> -b onus/<sprint> sprint/<epic>`, and why; status `planned` until the confirmation; push each `onus/<sprint>` after its plan commit | check 6-split-skill.mjs
- the ship skill, step 2: one line for each slot, 120 characters (80 with CJK), 3 items, 15 lines | check 7-ship-skill.mjs
- the checks skill: the first comment lines are shown to the person as is and say only what the check proves; a check pins no count, date or exact output format | check 8-checks-skill.mjs
- lock, verify, ci, void, guard, report and the hooks keep their other behaviour; the run log and BLOCKED.md keep their words | test scripts/onus.test.mjs, scripts/onus-flow.test.mjs, scripts/onus-ci.test.mjs (npm test)
- the locked checks of earlier sprints that pin `1 runs` are voided with a replacement in their sprint | none: the void is in the lock of that sprint, and `onus ci` runs it there
- an adopting project: the agent makes worktrees, runs ci against the epic branch, voids an earlier check in its sprint | none: the checks read the words of the skills; only a real run with a model shows the behaviour
- the English is clear and in ASD-STE100 style | none: a taste; the checks hold only the key words
