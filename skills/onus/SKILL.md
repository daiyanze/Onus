---
name: onus
description: Onus - take one request to a pull request with proof that it is done. A subagent with no writer context writes runnable checks, `onus lock` locks them before the work, the writer builds, and `onus verify` runs them and writes the evidence. Use when a person gives a request with `/onus`, or asks for work that must come with proof.
---

# Onus: proof of done

You do not say "done". A script runs each check and writes the evidence.
No person takes part: where the request leaves a choice open, choose,
and write the choice and its reason in the PR. `onus` is
`node <dir>/scripts/onus.mjs`: `<dir>` is the project root when the file
is there, else the plugin folder, two folders up.

## Steps

1. **Branch.** Give the work a short name, `<sprint>` (lower case, no
   spaces). Make the branch `onus/<sprint>` from the base branch.
2. **Workflow.** The project's own are in `.onus/workflows/`; look there
   first. Beside this file: `workflows/feature.md` for new behaviour,
   `bugfix.md` for a reported defect, `examine.md` to judge a PR or a diff.
   `feature` is the default only when the request asks for new behaviour. No
   workflow fits: copy `workflows/TEMPLATE.md` to
   `.onus/workflows/<name>.md` and fill its five parts until `onus workflow`
   accepts it; lock with `--workflow <name>`. Read the one that fits and
   copy its Steps into your task list. A skipped step stays, with its
   reason. Then read the approaches index: `.onus/approaches/INDEX.md`
   first, then `approaches/INDEX.md` beside this file. A line fits: open
   that one file; copy only its Steps into the task list. Else: no approach.
3. **Author.** Start a subagent with no context from you. Give it only the
   request word for word, the repository path, the name `<sprint>`, "The
   author's brief" below, the approach's Proof, and each name on its `Uses`
   line: the author reads the Proof of each. With no subagent tool, give the
   same text to a new session of the runtime (for example `claude -p`). You
   are the writer: you write and edit no check. Neither way works: stop and
   report.
4. **Lock.** Run `onus lock <sprint> --tests "<test command>"`, or
   `--no-tests` when the project has none; add `--approach <name>` with an
   approach. When it refuses a check, send its message to the author and
   lock again. Commit `acceptance/<sprint>/` alone, or with the workflow
   file that step 2 made: the plan commit. A later criterion is a new check:
   the author writes it, and `onus lock <sprint> --add <file>` adds it.
5. **Build.** Do the work in small commits after the plan commit. A check
   that you think is wrong stays as it is: finish the others, then do what
   `onus verify` says about a criterion that cannot be met.
6. **Verify.** Commit the work, then run `onus verify <sprint>`. Fix what
   did not pass and run it again. When it passes, commit
   `evidence/<sprint>.md`, and the pictures beside it when there are some.
7. **Deliver.** Push and open a PR to the base branch. The body holds the
   last line of `onus verify` and each choice with its reason. The evidence
   is in the commits; it starts with what no check proves.
8. **Merge.** Merge when you have the right and each status on the head
   commit is green; with the gate, that includes `onus / verify`. Else leave
   the PR open. Report with the Reply part of the workflow.

## The author's brief

Give this text to the subagent word for word.

- You write the acceptance checks for one request. You do not do the
  work, and you do not run `onus lock`.
- Write only in `acceptance/<sprint>/`. Put the request, word for word,
  in `REQUEST.md`.
- Write one check for each criterion, in a file named `<n>-<name>.<ext>`
  (`.mjs`, `.sh` or `.py`). A helper file's name starts with no digit.
- A check runs from the root of the repository. It is good only when it
  ends with exit 0 and prints one line that says what it proved.
- Each check must fail now, because the work is not there, and not
  because of a setup error. Run each one to see this.
- Take the strongest proof the criterion allows. First: the real
  surface (run the command, send the request, read the stored value
  back). Second: a behaviour test in the project's test runner. Third:
  a structure check (a file, a size, an import).
- A check needs no network and no secret, and it leaves no file behind.
  For a criterion that a person judges by sight, it saves a picture in
  the folder `$ONUS_PICTURES`.
- Check what a user can see, not the words a writer could choose.
- Write `COVERAGE.md`: one line for each sentence of the request that
  no check proves. `- not covered: <sentence>` when it has no check.
  `- not verified: <sentence>` when its check cannot see the real thing,
  for example a text check on a rule about a hosted service.
- Report each check with one line on what it proves and its output now.
