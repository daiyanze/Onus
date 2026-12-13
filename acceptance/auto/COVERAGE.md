# Coverage: auto

- skills/auto/SKILL.md exists, model-invocable, `name: auto`, a one-sentence description (a requirement for auto development, or a person asks to run the whole flow), short | check 1-skill-file.mjs
- split: the split skill by its path; clarify, plan file, one worktree for each sprint, one confirmation, plan commits pushed | check 2-split.mjs
- workers: a sprint whose `after` sprints are merged gets one `claude -p` worker in its worktree, with `--permission-mode`, `--max-budget-usd`, `--output-format json`, in the background, at most 3 at a time (the person can change it); its output to a file outside the repository; no `--max-turns` | check 3-workers.mjs
- the worker prompt: the sprint, the worktree, skills/onus/SKILL.md steps 5 to 7 and skills/ship/SKILL.md step 2 only by path; verify until pass or stop; `onus report` and `--check` to a report file outside the repository; no push, no PR | check 4-worker-prompt.mjs
- the orchestrator owns ship steps 3 to 7: it runs `onus verify <sprint>` itself, pushes, opens the PR to `sprint/<epic>`, waits for PR events, merges by the ship rule, sets the plan file status; blocked or capped: no PR, report to the person, later sprints wait | check 5-orchestrator.mjs
- progress: one line for each sprint (ship step 6), the epic table (ship step 7), at most 3 lines of what the person must do; numbers only from the scripts | check 6-progress.mjs
- stop: blocked or capped and nothing else can run, a worker exits with no report, the person says stop; never raise a cap | check 7-stop.mjs
- README helper skills table row for `auto`; README and AGENTS.md count the helper skills in a word that equals the skill folders (no fixed number); AGENTS.md skill list and the onus skill name `auto` | check 8-docs.mjs
- lock, verify, ci, void, guard, report and the hooks keep their behaviour (no script change) | test scripts/onus.test.mjs, scripts/onus-flow.test.mjs, scripts/onus-ci.test.mjs (npm test)
- the locked check of an earlier sprint that pins "five helper skills" is voided with a replacement in its sprint | none: the void is in the lock of that sprint, and `onus ci` runs it there
- `claude -p` with these flags starts a worker that runs the hooks, reads the skills by path, and writes the report | none: it needs a logged-in `claude`; only a real run shows it
- a model follows the skill: workers in parallel, verify by the orchestrator, merge by the ship rule, the stop rules | none: the checks read the words of the skill; only a real run with a model shows the behaviour
- the English is clear and in ASD-STE100 style | none: a taste; the checks hold only the key words
- a stub that lists the key words with no sense passes the checks | none: a skill is text; the review of the PR reads it
