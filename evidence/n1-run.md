# Evidence: n1-run

**pass** · 7 of 7 checks pass · head bf82df3 · plan 6384b70 · lock 7502a88ba055
2026-12-06T09:55:35.397Z · onus 0.15.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Sprint N1, unit 4 (issue #303): `onus run` (verify first, no work, `ONUS_SESSION`), the README rows and the header of `onus-verify.yml`.
- not covered: Plan: `docs/plans/assurance-layer.md`, revision 11, part B, items 6 to 9. Faults A5, A6 and A7 of part A.
- not covered: The continue command gets what did not pass in the last `onus verify`, as now.
- not verified: The header of `onus-verify.yml` says what `onus ci` runs: `onus verify <sprint> --require-evidence` for each sprint that the pull request touches, and the plan proof.

## Request

> Sprint N1, unit 4 (issue #303): `onus run` (verify first, no work, `ONUS_SESSION`), the README rows and the header of `onus-verify.yml`.
> 
> Plan: `docs/plans/assurance-layer.md`, revision 11, part B, items 6 to 9. Faults A5, A6 and A7 of part A.
> 
> 6. `onus run`, verify first. `onus run` runs `onus verify` before the first start. If the result is `pass` or `blocked`, it returns with 0 starts. Each call is safe: a timer, `/loop` or a scheduled task can call it again.
> 7. `onus run`, no work. If the state after the agent's exit is the state before its start, the run ends: result `fail`, note `the agent did no work`, exit 1. It does not start again by itself.
> 8. `ONUS_SESSION`. `onus run` gives both commands the variable `ONUS_SESSION`: a UUID for the sprint, kept in the git folder.
>    - No id there: it makes one and uses the start command.
>    - An id there: it uses the continue command.
>    - A start or a continue that did no work removes the id.
> 
>    README: the Claude Code row becomes `claude -p --session-id "$ONUS_SESSION" "$ONUS_PROMPT"` and `claude -p --resume "$ONUS_SESSION" "$ONUS_PROMPT"`. The Codex row keeps `resume --last`: `codex exec` takes no id at the start. Both rows stay "not confirmed yet". `scripts/onus.mjs` names no runtime.
> 9. Words. The header of `onus-verify.yml` says that the gate gives `--base` to `onus verify`. It does not, since #201. Make the header true.
> 
> The lead's choices:
> - The id is in the file `onus-session-<sprint>` of the git folder (`git rev-parse --git-path`).
> - The start command gets the prompt (`--prompt <file>` or the default). The continue command gets what did not pass in the last `onus verify`, as now.
> - After 0 starts, the last line is `onus run: <result> after 0 starts. ...`.
> - The README example under the table and the same rows of `README.zh-CN.md` change with the table.
> - The header of `onus-verify.yml` says what `onus ci` runs: `onus verify <sprint> --require-evidence` for each sprint that the pull request touches, and the plan proof.
> 
> Test: in a fixture repository, with shell commands as the agent: `onus run` on work that passes makes 0 starts. A start command and a continue command that exit 1 at once give one start, `fail (the agent did no work)`, exit 1, no `blocked`, and no id file after. A start command that does work but not all of it, then a second `onus run`: the second call uses the continue command, with the same `ONUS_SESSION`. The README rows are as item 8 says. The header of `onus-verify.yml` does not say that `onus verify` gets `--base`.

## Project tests: pass

`npm test`

## Passed

### 1-pass-zero-starts.mjs: pass

Before, at the lock (1):
```
not met: call 1: wanted 0 starts, exit 0, last line "onus run: pass after 0 starts. ..."; got 1 starts, exit 0, last line "onus run: pass after 1 starts. Evidence: evidence/s1.md"
```
Now (0):
```
work that passes: two calls of onus run each make 0 starts, exit 0, "onus run: pass after 0 starts."
```

### 2-blocked-zero-starts.mjs: pass

Before, at the lock (1):
```
not met: wanted 0 starts, exit 3, last line "onus run: blocked ... after 0 starts. ..."; got 1 starts, exit 3, last line "onus run: blocked (see BLOCKED.md) after 1 starts. Evidence: evidence/s1.md"
```
Now (0):
```
blocked work: onus run makes 0 starts, exit 3, "onus run: blocked (see BLOCKED."
```

### 3-no-work-start.mjs: pass

Before, at the lock (1):
```
not met: wanted one start, "onus run: fail (the agent did no work)", exit 1, no blocked, no session file; got starts: ["start","continue","continue","continue","continue","continue","continue","continue","continue","continue","continue","continue","continue","continue","continue","continue","continue","continue","continue","continue"]; last line "onus run: fail (stopped after 20 starts) after 20 starts. Evidence: evidence/s1.md"
```
Now (0):
```
an agent that did no work: 1 start, "onus run: fail (the agent did no work)", exit 1, no blocked, no onus-session-s1 after
```

### 4-session-continue.mjs: pass

Before, at the lock (1):
```
not met: first call: wanted one start with a UUID in $ONUS_SESSION; got ["start "] (onus run: start 1 of at most 1 | onus run: verify fail | onus run: fail (stopped after 1 starts) after 1 starts. Evidence: evidence/s1.md)
```
Now (0):
```
start got a UUID in ONUS_SESSION and the prompt, the id was kept in onus-session-s1; the second onus run used the continue command with the same id and passed
```

### 5-no-work-continue.mjs: pass

Before, at the lock (1):
```
not met: after a start that did work, wanted onus-session-s1 in the git folder; there is none (onus run: start 1 of at most 1 | onus run: verify fail | onus run: fail (stopped after 1 starts) after 1 starts. Evidence: evidence/s1.md)
```
Now (0):
```
a continue that did no work: one call, "onus run: fail (the agent did no work)", exit 1, onus-session-s1 removed
```

### 6-readme-rows.mjs: pass

Before, at the lock (1):
```
not met: README.md Claude Code row: ["`claude -p \"$ONUS_PROMPT\"`","`claude -p --continue \"$ONUS_PROMPT\"`","not confirmed yet"]; README.md example under the table: "```bash\nnode scripts/onus.mjs run <sprint> \\\n  --start 'claude -p \"$ONUS_PROMPT\"' \\\n  --continue 'claude -p --continue \"$ONUS_PROMPT\"'\n```"; README.zh-CN.md Claude Code row: ["`claude -p \"$ONUS_PROMPT\"`","`claude -p --continue \"$ONUS_PROMPT\"`","尚未确认"]; README.zh-CN.md example under the table: "```bash\nnode scripts/onus.mjs run <sprint> \\\n  --start 'claude -p \"$ONUS_PROMPT\"' \\\n  --continue 'claude -p --continue \"$ONUS_PROMPT\"'\n```"
```
Now (0):
```
README.md and README.zh-CN.md: Claude Code rows and examples use --session-id/--resume "$ONUS_SESSION", Codex keeps resume --last, both not confirmed yet; scripts/onus.mjs names no runtime
```

### 7-verify-yml-header.mjs: pass

Before, at the lock (1):
```
not met: the header still says --base: " `onus verify <sprint> --base <base> --require-evidence` for each sprint that the pull request touches"
```
Now (0):
```
the header of onus-verify.yml says onus verify <sprint> --require-evidence, with no --base
```
