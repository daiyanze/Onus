# Coverage: ship

- skills/ship/SKILL.md exists, model-invocable, `name: ship`, a description that says when to use it (after `onus verify` passes, to a merged PR), about 80 lines | check 1-skill-file.mjs
- start only when `onus verify <sprint>` passes; else back to the work, onus skill step 6 | check 2-start.mjs
- the report: `onus report <sprint>`, fill only its slots, `onus report <sprint> --check <file>` until exit 0; only results a person can see, not the process; no praise words; no repeat of the script's numbers | check 3-report.mjs
- the PR: base `sprint/<epic>` when the sprint is in `.onus/<epic>.md`, else the base branch; body is the checked report with the full verify report in `<details>` | check 4-pr.mjs
- CI: wait for PR events, no polling loop; when red change only the work, never a check, the lock or a test; verify again and push; at most 3 rounds, then stop with the blocked form | check 5-ci.mjs
- merge: each required status green, no conflict; to `sprint/<epic>` and to the base too; not when told to wait; never with a red or missing required status; never bypass a ruleset | check 6-merge.mjs
- after the merge: status `merged` in `.onus/<epic>.md`; the one-line result in the exact form | check 7-after-merge.mjs
- the epic: one PR from `sprint/<epic>` to the base with the table sprint, result, PR, one sentence and at most 3 lines for the person; merged by rule (5) | check 8-epic.mjs
- README helper skills table, AGENTS.md skill list and the onus skill's step 8 name `ship`; README and AGENTS.md count five helper skills | check 9-docs.mjs
- lock, verify, ci, void, guard and the hooks keep their behaviour (no script change) | test scripts/onus.test.mjs, scripts/onus-flow.test.mjs, scripts/onus-ci.test.mjs (npm test)
- `onus report` and `onus report --check` exist and behave as the skill says | none: a parallel change adds them; this sprint only names them
- a model follows the skill: waits for events, stops after 3 rounds, merges only when green | none: the checks read the words of the skill; only a real run with a model shows the behaviour
- GitHub refuses a merge with a red or missing required status | none: the ruleset on GitHub does it, not this repository
- the skill's English is clear and in ASD-STE100 style | none: a taste; the checks hold only the key words
- a stub that lists the key words with no sense passes the checks | none: a skill is text; the review of the PR reads it
