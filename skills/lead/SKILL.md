---
name: lead
description: Lead - the full method of Onus for one request. A subagent with no context from the work writes the checks, `onus lock` locks them, the lead does the work, and `onus verify` writes the evidence. With a writer subagent too, it cost 4 to 6 times a session with no method in the bench; the core is `/onus`. Use only when a person gives a request with `/lead`, or asks for checks from an agent that does not see the work.
---

# Lead: the full method

The core is the skill `onus`: one session writes the checks, locks them and verifies. This skill adds an
author with a separate context: the author is a subagent, and you, the lead, do the work. With a writer subagent too, in 5 bench runs
it cost 4 to 6 times a session with no method, with no gain in quality; thus a writer subagent is not the default.

You do not say "done". A script runs each check and writes the evidence. No person takes part:
make each open choice, and write it with its reason in the PR. Do every step, in order, for every
request, a small one too: the author is a subagent even for a few lines (a check from the writer's
own context proves nothing), and work without the lock and `onus verify` is not done.
- `onus` is `node scripts/onus.mjs`, run from the project root: look there first. Run `ls scripts/onus.mjs` before you say that the file is absent. Only when it is absent, use `node <dir>/scripts/onus.mjs`: `<dir>` is the plugin folder, two folders up from this file.
- Before the plan commit, change, stage or commit no file outside `acceptance/<sprint>/` and the workflow file of step 2. Do not do it to try a fix either.
- Work that you made for this request before the lock is not the work of the method. Discard only that work (revert your own changes). Do not keep it on another branch, and do not cherry-pick it after the plan commit. Changes that were in the tree before the request are not yours: do not discard them; stop and ask.

## Steps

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
5. **Work.** You are the writer: follow `writer.md` beside this file
   yourself, from its step 1. Start a writer subagent only when the person
   asks for one, or in a sprint of more than one request: give it paths,
   not text (the request, `acceptance/<sprint>/`, the workflow file, the
   approach file or "no approach", and `writer.md`). One writer subagent at
   a time. Start it in the foreground, or start it and end the turn: the
   runtime gives its report. Do not poll with `sleep`.
6. **Verify.** Run `onus verify <sprint>` yourself, also after a writer subagent reports.
7. **Again.** `onus verify` does not pass: correct the work and verify again. Continue a
   writer subagent where the runtime can; give it the result line and the evidence file's
   path. A wrong check: write `BLOCKED.md`; a new author, with no context
   from the work, decides; then the lead may `onus lock --void` it.
8. **Merge.** Merge when you have the right and each status on the head
   commit is green; with the gate, that includes `onus / verify`. Else leave
   the PR open. Report with the Reply part of the workflow.

## The author's brief

- You write the acceptance checks for one request: no work, no `onus lock`.
- Write only in `acceptance/<sprint>/`: the request, word for word, in `REQUEST.md`.
- Write one check for each criterion, in a file named `<n>-<name>.<ext>`
  (`.mjs`, `.sh` or `.py`). A helper file's name starts with no digit.
- A check runs from the root of the repository; its first 5 lines can state
  another folder, `// cwd: lib`, and variables, `// env: PYTHONPATH=$ONUS_ROOT/lib`
  (`$ONUS_ROOT`: the root). A check does not run the whole
  test command (`--tests` does). It passes with exit 0 and prints one line:
  the behaviour, in one plain sentence (`A wrong password shows "Wrong password".`).
- A check can run a test file of the project: its first 5 lines name the file,
  `// test: test/login.test.mjs`. The lock holds the file's content: a change
  after the lock is tamper. Commit the file in the plan commit, with the checks.
- Each check must fail now for lack of the work, not for a setup error: run it.
- Take the strongest proof the criterion allows; the check's first lines
  state the level, `// level: <level>` (`#` in `.sh` and `.py`): `surface` (run
  the command, send the request, read the stored value back), else `test`
  (a behaviour test in the project's runner), else `structure` (a file).
- A check needs no network and no secret, and it leaves no file behind. For
  a criterion that a person judges by sight, save a picture in `$ONUS_PICTURES`.
- Check what a user can see, not the words a writer could choose.
- Write `COVERAGE.md`: one line for each sentence of the request that
  no check proves. `- not covered: <sentence>` when it has no check.
  `- not verified: <sentence>` when its check cannot see the real thing,
  for example a text check on a rule about a hosted service.
- Report each check with one line on what it proves and its output now.
