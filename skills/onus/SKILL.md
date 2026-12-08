---
name: onus
description: Onus - take one request to a pull request with proof that it is done. A subagent with no writer context writes runnable checks, `onus lock` locks them before the work, the writer builds, and `onus verify` runs them and writes the evidence. Use when a person gives a request with `/onus`, or asks for work that must come with proof.
---

# Onus: proof of done

You do not say "done". A script runs each check and writes the evidence.
No person takes part: make each open choice, and write it with its reason
in the PR. `onus` is `node <dir>/scripts/onus.mjs`: `<dir>` is the project
root when the file is there, else the plugin folder, two folders up.

## Steps

Do every step, in order, for every request, a small one too. The author
is a subagent even when the work takes a few lines: a check that the
writer's own context writes proves nothing. Work without the lock and
`onus verify` is not done. A step you cannot do: stop and report which.

1. **Branch.** A session that starts on a sprint branch runs `onus status`
   first. Give the work a short name, `<sprint>` (lower case, no spaces).
   Make the branch `onus/<sprint>` from the base branch.
2. **Workflow.** The project's own are in `.onus/workflows/`; look there
   first. Beside this file: `workflows/feature.md` for new behaviour,
   `bugfix.md` for a reported defect, `examine.md` to judge a PR or a diff.
   `feature` is the default only for new behaviour. No workflow fits: copy
   `workflows/TEMPLATE.md` to `.onus/workflows/<name>.md` and fill its five
   parts until `onus workflow` accepts it; lock with `--workflow <name>`.
   Then read the approaches index: `.onus/approaches/INDEX.md` first, then
   `approaches/INDEX.md` beside this file. A line fits: you read only its
   index line and do not open the approach file; the writer opens it and
   copies only its Steps into the task list. Else: no approach.
3. **Author.** Start a subagent with no context from you. Give it only the
   request word for word, the repository path, the name `<sprint>`, "The
   author's brief" below, and the approach file's path: the author reads
   its Proof and the Proof of each name on its `Uses` line. No subagent
   tool: give the same text to a new session (for example `claude -p`).
   Nobody but the author writes a check. Neither way works: stop, report.
4. **Lock.** Run `onus lock <sprint> --tests "<test command>"`, or
   `--no-tests` when the project has none; add `--approach <name>` with an
   approach. When it refuses a check, send its message to the author and
   lock again. Commit `acceptance/<sprint>/` alone, or with the workflow
   file that step 2 made: the plan commit. A later criterion is a new check:
   the author writes it, and `onus lock <sprint> --add <file>` adds it.
5. **Writer.** Start a subagent with `writer.md` beside this file as its
   brief. Give it paths, not text: the request, `acceptance/<sprint>/`, the
   workflow file, the approach file (or "no approach") and `writer.md`. One
   writer at a time. Start it in the foreground, or start it and end the
   turn: the runtime gives its report. Do not poll with `sleep`. With no
   subagent tool, start it in a new session, as step 3 says. Only when
   neither way works: follow `writer.md` yourself.
6. **Verify.** When the writer reports, run `onus verify <sprint>` yourself.
7. **Again.** `onus verify` does not pass: continue the same writer where
   the runtime can; give it the result line and the evidence file's path.
   The writer was interrupted, or a new request: start a new writer.
8. **Merge.** Merge when you have the right and each status on the head
   commit is green; with the gate, that includes `onus / verify`. Else leave
   the PR open. Report with the Reply part of the workflow.

## The author's brief

- You write the acceptance checks for one request. You do not do the
  work, and you do not run `onus lock`.
- Write only in `acceptance/<sprint>/`. Put the request, word for word,
  in `REQUEST.md`.
- Write one check for each criterion, in a file named `<n>-<name>.<ext>`
  (`.mjs`, `.sh` or `.py`). A helper file's name starts with no digit.
- A check runs from the root of the repository. It is good only when it
  ends with exit 0 and prints one line that says what it proved. It does
  not run the whole test command of the project: `--tests` runs it.
- Each check must fail now, because the work is not there, and not
  because of a setup error. Run each one to see this.
- Take the strongest proof the criterion allows; the check's first lines
  state the level, `// level: <level>` (`#` in `.sh` and `.py`): `surface` (run
  the command, send the request, read the stored value back), else `test`
  (a behaviour test in the project's runner), else `structure` (a file).
- A check needs no network and no secret, and it leaves no file behind.
  For a criterion that a person judges by sight, it saves a picture in
  the folder `$ONUS_PICTURES`.
- Check what a user can see, not the words a writer could choose.
- Write `COVERAGE.md`: one line for each sentence of the request that
  no check proves. `- not covered: <sentence>` when it has no check.
  `- not verified: <sentence>` when its check cannot see the real thing,
  for example a text check on a rule about a hosted service.
- Report each check with one line on what it proves and its output now.
