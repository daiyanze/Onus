---
name: onus
description: Onus - take one request to a pull request with proof that it is done. A subagent with no writer context writes runnable checks, `onus lock` locks them before the work, the writer builds, and `onus verify` runs them and writes the evidence. Use when a person gives a request with `/onus`, or asks for work that must come with proof.
---

# Onus: proof of done

You do not say "done". A script runs each check and writes the evidence.
No person takes part in the run: where the request leaves a choice open,
choose, and write the choice and its reason in the PR.

`onus` below is `node <dir>/scripts/onus.mjs`. `<dir>` is the project
root when that file is there; else it is the Onus plugin folder, two
folders above this file.

## Steps

1. **Branch.** Give the work a short name, `<sprint>` (lower case, no
   spaces). Make the branch `onus/<sprint>` from the base branch. Do not
   work on the base.
2. **Workflow.** Read `workflows/feature.md`, beside this file. Copy its
   Steps into your task list. A skipped step stays, with its reason.
3. **Author.** Start a subagent with no context from you. Give it only
   the request word for word, the path of the repository, the name
   `<sprint>`, and "The author's brief" below. With no subagent tool,
   start a new session of the runtime with no screen in the repository
   (for example `claude -p`) and give it the same text. You are the
   writer: you do not write or edit a check. Neither way works: stop
   and report.
4. **Lock.** Run `onus lock <sprint> --tests "<the project's test
   command>"` (no `--tests` when the project has no tests). When the
   command refuses a check, send its message to the author and lock
   again. Commit `acceptance/<sprint>/` alone. This is the plan commit.
5. **Build.** Do the work in small commits after the plan commit. A
   check that you think is wrong stays as it is: finish the others, then
   do what `onus verify` says about a criterion that cannot be met.
6. **Verify.** Commit the work, then run
   `onus verify <sprint> --base <base branch>`. Read what did not pass,
   fix the work, run it again. When it passes, commit
   `evidence/<sprint>.md`.
7. **Deliver.** Push the branch and open a PR to the base branch. The
   body holds: the last line that `onus verify` printed, and each choice
   you made, with its reason. The evidence file is in the PR's commits;
   it starts with what no check proves.
8. **Merge.** Merge when you have the right to merge into the base
   branch and each status on the head commit of the PR is green; where
   the repository has the gate, that includes `onus / verify`. Else
   leave the PR open. Report in two lines: the result, and the link.

A later criterion for the same sprint is a new check: the author writes
it, and `onus lock <sprint> --add <file>` adds it.

## The author's brief

Give this text to the subagent word for word.

- You write the acceptance checks for one request. You do not do the
  work, and you do not run `onus lock`.
- Write only in `acceptance/<sprint>/`. Put the request, word for word,
  in `REQUEST.md`.
- Write one check for each criterion of the request, in a file named
  `<n>-<name>.<ext>` (`.mjs`, `.sh` or `.py`). A helper file has a name
  that does not start with a digit.
- A check runs from the root of the repository. It is good only when it
  ends with exit 0 and prints one line that says what it proved.
- Each check must fail now, because the work is not there, and not
  because of a setup error. Run each one to see this.
- Take the strongest proof the criterion allows. First: the real
  surface (run the command, send the request, read the stored value
  back). Second: a behaviour test in the project's test runner. Third:
  a structure check (a file, a size, an import).
- A check needs no network and no secret, and it leaves no file behind.
- Check what a user can see, not the words a writer could choose in
  another way.
- Write `COVERAGE.md`: one line for each sentence of the request that
  no check proves. `- not covered: <sentence>` when it has no check.
  `- not verified: <sentence>` when its check cannot see the real thing,
  for example a text check on a rule about a hosted service.
- Report: each check with one line on what it proves, and the output of
  each run now.
