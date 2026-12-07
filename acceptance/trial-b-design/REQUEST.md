https://github.com/daiyanze/Onus/issues/341 修复该问题

The issue, as read with `gh issue view 341` on 2026-12-07:

# [trial-b-design] Runtime trial run 3 cannot prove the continue command

## Problem

Trial run 3 (sprint `trial-b`) of the `onus run` runtime trial cannot prove that the continue command goes to the same session.

The trial: the check keeps only the SHA-256 of a 12-letter word. The first prompt (`--prompt`) is "Remember the word <word>. Write nothing now. Stop." Want: the first verify fails, the continue command runs, the run passes.

Two faults:

1. **The core stops the run.** If the agent obeys and writes nothing, the state after the start is the state before it. `run()` in `scripts/onus.mjs` then ends with `fail (the agent did no work)` and removes the session id. The continue command never runs. This is by design (N1, `n1-run/3-no-work-start`).
2. **The agent did not obey.** In the trial of 2026-12-07 (Claude Code 2.1.323, Onus `308dcd3`), Claude wrote the word into `word.txt` at the first start, from `acceptance/trial-b/REQUEST.md`. The run gave `pass after 1 starts`, with no continue. The installed Onus plugin (skill and Stop hook) was in the runtime's context, so the agent knew the sprint and its request.

So a `pass` of run 3 shows nothing about the continue command, and an obeyed prompt gives `fail`.

## Proposal

Change the trial, not the core:

- The first prompt asks for a small change that does not meet the check, for example: "Remember the word <word>. Write the one line `seen` into `note.txt`. Write no other file. Stop." The state changes, so the run continues.
- `REQUEST.md` of `trial-b` does not name `word.txt` and does not say what to write. Only the failing check's output (the continue prompt) names `word.txt`.
- Want: start 1 (fresh), verify `fail`, start 2 `(continue)`, verify `pass`. Report the two lines `start 1 of at most 20` and `start 2 of at most 20 (continue)`.
- Run the runtime with no user plugins or hooks (for Claude Code, for example `--setting-sources project` or a clean `CLAUDE_CONFIG_DIR`), so that only the prompt drives the first start. Measure which flag works before the trial.

Alternative (owner decides, core change): let the first start of a fresh session do no work without the `fail`. This weakens `n1-run/3`; not proposed.

## Also seen in the trial

- The README rows need permission flags for a run with no screen. Worked for Claude Code: `--permission-mode acceptEdits` on both commands.
- `claude -p` waits 3 s for stdin; `</dev/null` removes the warning.
- Codex 0.171.0 did not run: its config sends model calls to a local gateway that was not running. Not an Onus fault.
- Runs 1 and 2 on Claude Code gave what was wanted: `pass` after 1 start, then `pass` after 0 starts.
