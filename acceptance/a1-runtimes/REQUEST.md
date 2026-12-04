Issue #150 (remaining part): the runtime commands for `onus run`.

`onus run <sprint> --start "<command>" --continue "<command>"` takes the two commands of a runtime as configuration: the command that starts the agent with no screen, and the command that continues the same session. The prompt is in `$ONUS_PROMPT`.

Write the two lines of each runtime in a small section of README.md; do not put them in code.

Done when:
- README.md has one small section on the runtimes of `onus run`. For Claude Code (`claude -p`) and for Codex (`codex exec`) it gives two commands each: the start command and the command that continues the same session. Each command uses `$ONUS_PROMPT`.
- The section shows one full `onus run` line that uses `--start` and `--continue`.
- For each runtime the section says whether a probe confirmed the commands (confirmed, or not confirmed yet).
- `scripts/onus.mjs` holds no runtime command: neither `claude -p` nor `codex exec` is in it.
