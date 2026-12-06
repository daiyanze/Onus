Sprint N1, unit 4 (issue #303): `onus run` (verify first, no work, `ONUS_SESSION`), the README rows and the header of `onus-verify.yml`.

Plan: `docs/plans/assurance-layer.md`, revision 11, part B, items 6 to 9. Faults A5, A6 and A7 of part A.

6. `onus run`, verify first. `onus run` runs `onus verify` before the first start. If the result is `pass` or `blocked`, it returns with 0 starts. Each call is safe: a timer, `/loop` or a scheduled task can call it again.
7. `onus run`, no work. If the state after the agent's exit is the state before its start, the run ends: result `fail`, note `the agent did no work`, exit 1. It does not start again by itself.
8. `ONUS_SESSION`. `onus run` gives both commands the variable `ONUS_SESSION`: a UUID for the sprint, kept in the git folder.
   - No id there: it makes one and uses the start command.
   - An id there: it uses the continue command.
   - A start or a continue that did no work removes the id.

   README: the Claude Code row becomes `claude -p --session-id "$ONUS_SESSION" "$ONUS_PROMPT"` and `claude -p --resume "$ONUS_SESSION" "$ONUS_PROMPT"`. The Codex row keeps `resume --last`: `codex exec` takes no id at the start. Both rows stay "not confirmed yet". `scripts/onus.mjs` names no runtime.
9. Words. The header of `onus-verify.yml` says that the gate gives `--base` to `onus verify`. It does not, since #201. Make the header true.

The lead's choices:
- The id is in the file `onus-session-<sprint>` of the git folder (`git rev-parse --git-path`).
- The start command gets the prompt (`--prompt <file>` or the default). The continue command gets what did not pass in the last `onus verify`, as now.
- After 0 starts, the last line is `onus run: <result> after 0 starts. ...`.
- The README example under the table and the same rows of `README.zh-CN.md` change with the table.
- The header of `onus-verify.yml` says what `onus ci` runs: `onus verify <sprint> --require-evidence` for each sprint that the pull request touches, and the plan proof.

Test: in a fixture repository, with shell commands as the agent: `onus run` on work that passes makes 0 starts. A start command and a continue command that exit 1 at once give one start, `fail (the agent did no work)`, exit 1, no `blocked`, and no id file after. A start command that does work but not all of it, then a second `onus run`: the second call uses the continue command, with the same `ONUS_SESSION`. The README rows are as item 8 says. The header of `onus-verify.yml` does not say that `onus verify` gets `--base`.
