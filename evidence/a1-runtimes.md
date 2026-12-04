# Evidence: a1-runtimes

**pass** · 3 of 3 checks pass · head 81ff00f+changes · plan 203e5eb · lock 86663fdded6f
2026-12-04T08:36:12.744Z · onus 0.5.0 · node v22.23.5 · runtime claude-code-cloud · model claude-fable-5-2

## Request

> Issue #150 (remaining part): the runtime commands for `onus run`.
> 
> `onus run <sprint> --start "<command>" --continue "<command>"` takes the two commands of a runtime as configuration: the command that starts the agent with no screen, and the command that continues the same session. The prompt is in `$ONUS_PROMPT`.
> 
> Write the two lines of each runtime in a small section of README.md; do not put them in code.
> 
> Done when:
> - README.md has one small section on the runtimes of `onus run`. For Claude Code (`claude -p`) and for Codex (`codex exec`) it gives two commands each: the start command and the command that continues the same session. Each command uses `$ONUS_PROMPT`.
> - The section shows one full `onus run` line that uses `--start` and `--continue`.
> - For each runtime the section says whether a probe confirmed the commands (confirmed, or not confirmed yet).
> - `scripts/onus.mjs` holds no runtime command: neither `claude -p` nor `codex exec` is in it.

## Passed

### 1-two-commands-each.mjs: pass

Before, at the lock (1):
```
FAIL: README.md has no section with the runtime commands (`claude -p`, `codex exec`)
```
Now (0):
```
ok: one small README section gives a start and a continue command with $ONUS_PROMPT for claude -p and codex exec; scripts/onus.mjs holds neither
```

### 2-full-run-line.mjs: pass

Before, at the lock (1):
```
FAIL: README.md has no section with the runtime commands (`claude -p`, `codex exec`)
```
Now (0):
```
ok: the runtimes section shows a full `onus run` line with --start and --continue
```

### 3-probe-status.mjs: pass

Before, at the lock (1):
```
FAIL: README.md has no section with the runtime commands (`claude -p`, `codex exec`)
```
Now (0):
```
ok: the runtimes section states for Claude Code and for Codex whether the commands are confirmed
```
