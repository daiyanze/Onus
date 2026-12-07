# Runtime trial of `onus run`

A short trial of `onus run` with a real runtime: one session for each
runtime. It proves three things: a full run passes, a second call does no
start, and the continue command goes to the same session. Issue #341
gave the design of run 3.

## Before the trial

1. Work in a local folder that is in no repository. Clone Onus there and
   use `node <clone>/scripts/onus.mjs` (`onus` below). Write down its
   commit.
2. Run `claude --version` and `codex --version`. A runtime that is not
   installed or not logged in: its trial is `not run`, with the reason.
3. For each runtime, make a new git repository in a sub-folder, with one
   first commit.
4. Run the runtime with no user plugins or hooks. Then only the prompt
   drives the first start; an installed Onus plugin cannot tell the agent
   the sprint and its request. Measure the flag before the trial: in the
   trial repository, run the start command below with the prompt "List
   the skills and hooks that you have. Write no file." The answer must
   name no Onus skill and no Stop hook. If it names one, use a clean
   `CLAUDE_CONFIG_DIR` (a new folder, logged in one time) and measure
   again.

## Commands

Claude Code, with no screen and no user settings:

```sh
START='claude -p --setting-sources project --safe-mode --permission-mode acceptEdits --session-id "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null'
CONTINUE='claude -p --setting-sources project --safe-mode --permission-mode acceptEdits --resume "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null'
```

As lines for `onus run`:

```sh
onus run <sprint> --prompt <file> \
  --start 'claude -p --setting-sources project --safe-mode --permission-mode acceptEdits --session-id "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null' \
  --continue 'claude -p --setting-sources project --safe-mode --permission-mode acceptEdits --resume "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null'
```

- `--setting-sources project` loads no user settings, so no user plugin
  is on. `--safe-mode` turns off installed plugins, hooks and `CLAUDE.md`.
- `--permission-mode acceptEdits` lets the agent write files with no
  screen.
- `</dev/null`: else `claude -p` waits 3 s for stdin.

Codex: `codex exec "$ONUS_PROMPT"` and `codex exec resume --last
"$ONUS_PROMPT"`, with the flags that a run with no screen needs.

## Run 1: a full run

Sprint `trial-a`. The request: "Make the file `trial.txt` with the one
line `ok`." One check: it fails now, and it passes when the file holds
that line. `onus lock trial-a --no-tests`, the plan commit, then
`onus run trial-a`. Want: `pass`. Report the count of starts.

## Run 2: a second call

The same `onus run` line again. Want: `pass` after 0 starts.

## Run 3: the continue command

Sprint `trial-b`. This run proves that the continue command goes to the
same session. The agent must hear the word only from the first prompt,
and must learn the file only from the failing check.

1. Make a word of 12 random letters.
2. Copy [`REQUEST.md`](REQUEST.md) to `acceptance/trial-b/REQUEST.md`.
   It does not name the file and does not say what to write.
3. Write one check that keeps only the SHA-256 of the word. It passes
   when `word.txt` holds the word. When it fails, its output names
   `word.txt`.
4. `onus lock trial-b --no-tests`, then the plan commit.
5. Copy [`prompt-3.txt`](prompt-3.txt) to a file outside the repository
   and put the word in place of `<word>`. The prompt asks for a small
   change that does not meet the check (`note.txt`). So the state
   changes, and `onus run` does not stop with
   `fail (the agent did no work)`.
6. Run `onus run trial-b --prompt <file>` with the commands above.

Want: start 1 (fresh), verify `fail`, start 2 `(continue)`, verify
`pass`, and `pass after 2 starts`. Report these two lines of the output:

```text
onus run: start 1 of at most 20
onus run: start 2 of at most 20 (continue)
```

A `pass after 1 starts` shows nothing about the continue command: the
agent found the word in another place. `fail (the agent did no work)`
after start 1: the agent wrote no `note.txt`.

## Report

For each runtime: its version, the Onus commit, and for each run the
last line of `onus run` with the count of starts. For run 3, the two
lines above. Push nothing.
