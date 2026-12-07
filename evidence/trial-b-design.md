# Evidence: trial-b-design

**pass** · 5 of 5 checks pass · head 2822ee0 · plan 135c817 · lock c6ca9dc9b4cd
2026-12-07T04:14:02.899Z · onus 0.20.0 · node v26.7.0 · runtime unknown · model unknown

Levels: no level is stated by the checks (a lock of before the level rule).

Size: 511 lines added, 323 removed, 6 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Change the trial, not the core. (No check fails now for it: the core's `fail (the agent did no work)` on a first start stays, as `acceptance/n1-run/3-no-work-start.mjs` already holds.)
- not verified: The first prompt (`--prompt`) asks for a small change that does not meet the check. (Check 1 runs the real `onus run` with the trial's prompt file, but the agent is a fake that writes the files named in backticks; it cannot see what a real model does with the words.)
- not verified: Want: start 1 (fresh), verify `fail`, start 2 `(continue)`, verify `pass`. (Check 1 sees this with a fake agent; no real runtime runs. The trial itself is the owner's.)
- not verified: Run the runtime with no user plugins or hooks (for Claude Code, for example `--setting-sources project` or a clean `CLAUDE_CONFIG_DIR`), so that only the prompt drives the first start. (Check 3 sees the flag in the trial's commands; it cannot see that Claude Code then loads no plugin or hook.)
- not covered: Measure which flag works before the trial.
- not verified: The README rows need permission flags for a run with no screen. Worked for Claude Code: `--permission-mode acceptEdits` on both commands. (Check 5 runs the rows with a fake `claude`; it cannot see that the real `claude` accepts the flag.)
- not verified: `claude -p` waits 3 s for stdin; `</dev/null` removes the warning. (Check 5 sees /dev/null as stdin of the fake `claude`; not the real warning.)
- not covered: Codex 0.171.0 did not run: its config sends model calls to a local gateway that was not running. Not an Onus fault.
- not covered: Alternative (owner decides, core change): let the first start of a fresh session do no work without the `fail`.

## Request

> https://github.com/daiyanze/Onus/issues/341 修复该问题
> 
> The issue, as read with `gh issue view 341` on 2026-12-07:
> 
> # [trial-b-design] Runtime trial run 3 cannot prove the continue command
> 
> ## Problem
> 
> Trial run 3 (sprint `trial-b`) of the `onus run` runtime trial cannot prove that the continue command goes to the same session.
> 
> The trial: the check keeps only the SHA-256 of a 12-letter word. The first prompt (`--prompt`) is "Remember the word <word>. Write nothing now. Stop." Want: the first verify fails, the continue command runs, the run passes.
> 
> Two faults:
> 
> 1. **The core stops the run.** If the agent obeys and writes nothing, the state after the start is the state before it. `run()` in `scripts/onus.mjs` then ends with `fail (the agent did no work)` and removes the session id. The continue command never runs. This is by design (N1, `n1-run/3-no-work-start`).
> 2. **The agent did not obey.** In the trial of 2026-12-07 (Claude Code 2.1.323, Onus `308dcd3`), Claude wrote the word into `word.txt` at the first start, from `acceptance/trial-b/REQUEST.md`. The run gave `pass after 1 starts`, with no continue. The installed Onus plugin (skill and Stop hook) was in the runtime's context, so the agent knew the sprint and its request.
> 
> So a `pass` of run 3 shows nothing about the continue command, and an obeyed prompt gives `fail`.
> 
> ## Proposal
> 
> Change the trial, not the core:
> 
> - The first prompt asks for a small change that does not meet the check, for example: "Remember the word <word>. Write the one line `seen` into `note.txt`. Write no other file. Stop." The state changes, so the run continues.
> - `REQUEST.md` of `trial-b` does not name `word.txt` and does not say what to write. Only the failing check's output (the continue prompt) names `word.txt`.
> - Want: start 1 (fresh), verify `fail`, start 2 `(continue)`, verify `pass`. Report the two lines `start 1 of at most 20` and `start 2 of at most 20 (continue)`.
> - Run the runtime with no user plugins or hooks (for Claude Code, for example `--setting-sources project` or a clean `CLAUDE_CONFIG_DIR`), so that only the prompt drives the first start. Measure which flag works before the trial.
> 
> Alternative (owner decides, core change): let the first start of a fresh session do no work without the `fail`. This weakens `n1-run/3`; not proposed.
> 
> ## Also seen in the trial
> 
> - The README rows need permission flags for a run with no screen. Worked for Claude Code: `--permission-mode acceptEdits` on both commands.
> - `claude -p` waits 3 s for stdin; `</dev/null` removes the warning.
> - Codex 0.171.0 did not run: its config sends model calls to a local gateway that was not running. Not an Onus fault.
> - Runs 1 and 2 on Claude Code gave what was wanted: `pass` after 1 start, then `pass` after 0 starts.

## Project tests: pass

`npm test`

## Passed

### 1-run3-continues.mjs: pass

Before, at the lock (1):
```
not met: no prompt file of the trial: no file outside acceptance/, evidence/ and notes/ whose text starts with "Remember the word" (the first prompt of run 3, for `onus run --prompt <file>`)
```
Now (0):
```
run 3 with docs/trial/prompt-3.txt and docs/trial/REQUEST.md: start 1 changed the state without meeting the check, verify fail, start 2 (continue) in the same session wrote word.txt from the continue prompt, pass after 2 starts
```

### 2-request-hides-word.mjs: pass

Before, at the lock (1):
```
not met: no prompt file of the trial: no file outside acceptance/, evidence/ and notes/ whose text starts with "Remember the word" (the first prompt of run 3, for `onus run --prompt <file>`)
```
Now (0):
```
docs/trial/REQUEST.md (the REQUEST.md of trial-b) names neither word.txt, nor <word>, nor the word to remember
```

### 3-clean-runtime.mjs: pass

Before, at the lock (1):
```
not met: no prompt file of the trial: no file outside acceptance/, evidence/ and notes/ whose text starts with "Remember the word" (the first prompt of run 3, for `onus run --prompt <file>`)
```
Now (0):
```
the trial in docs/trial/ starts and continues Claude Code with --setting-sources project / --setting-sources project, so no user plugin or hook is in its context
```

### 4-report-lines.mjs: pass

Before, at the lock (1):
```
not met: no prompt file of the trial: no file outside acceptance/, evidence/ and notes/ whose text starts with "Remember the word" (the first prompt of run 3, for `onus run --prompt <file>`)
```
Now (0):
```
the trial in docs/trial/ says to report "start 1 of at most 20" and "start 2 of at most 20 (continue)"
```

### 5-readme-rows-headless.mjs: pass

Before, at the lock (1):
```
not met: README.md: the start `claude -p --session-id "$ONUS_SESSION" "$ONUS_PROMPT"` gives claude no --permission-mode acceptEdits (args: -p --session-id d0259dbf-66b5-42fa-834a-843069690590 Say hello in app.txt. )
```
Now (0):
```
the Claude Code rows of README.md and README.zh-CN.md, run by onus run, give --permission-mode acceptEdits and a closed stdin on both the start and the continue command
```
