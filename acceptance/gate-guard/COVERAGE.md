# Coverage: gate-guard

- guard refuses Edit, Write, MultiEdit, NotebookEdit outside acceptance/<sprint>/ on onus/<sprint> before the plan commit: exit 2, one stderr line | check 1-guard-refuses.mjs
- guard: a relative path resolves from cwd; `..` and a near-miss folder name (acceptance/<sprint>-2/) are outside | check 1-guard-refuses.mjs
- guard: a lock that is not committed is no plan commit; ONUS_SPRINT on another branch turns the guard on | check 1-guard-refuses.mjs
- guard exits 0 with no output: another branch, main, after the plan commit, a path in acceptance/<sprint>/, another tool, no stdin, bad stdin, no tool | check 2-guard-allows.mjs
- hooks.json: PreToolUse, matcher Edit|Write|MultiEdit|NotebookEdit, runs guard --hook; the Stop hook stays | check 3-hooks-json.mjs
- late hint in verify and ci: one line per work commit with an author date before the plan commit's; none for a later commit or for a commit that a merge of the base brings | check 4-late-hint.mjs
- late hint does not change the result or the exit code (pass stays 0, fail stays 1) | check 4-late-hint.mjs
- ci --require-sprint: no sprint is fail (exit 1) with the no-sprint line; a sprint that passes stays pass; tamper stays tamper | check 5-require-sprint.mjs
- ci without --require-sprint: no sprint is still pass | check 5-require-sprint.mjs
- onus-verify.yml passes --require-sprint only for a head branch onus/<name>, keeps --setup, and puts no ${{ }} in the shell | check 6-workflow.mjs
- the usage and the README command list name guard --hook and --require-sprint | check 7-usage.mjs
- lock, verify, ci, void and the Stop hook keep their behaviour | test scripts/onus.test.mjs, scripts/onus-ci.test.mjs, scripts/onus-flow.test.mjs (npm test)
- guard cannot see a file that Bash (or another tool) writes: `echo > file`, `sed -i`, a script | none: a PreToolUse hook sees only the tool call; Bash commands are not parsed
- the late hint finds only a commit whose author date is earlier; work done before the plan commit and committed after it with a new date is not seen | none: git keeps no other record of when the work was written
- the wording of the guard's stderr line and of the README rows | none: a taste; the checks hold only the words "plan commit" and the names
