---
name: onus
description: Onus - proof of done for one request, in one session. Write a runnable check for each criterion, lock the checks before the work with `onus lock`, do the work, and `onus verify` runs them and writes the evidence. Use when a person gives a request with `/onus`, or asks for work that must come with proof.
---

# Onus: proof of done

You do not say "done". A script runs each check and writes the evidence. Do every step, in order, for
every request, a small one too: work without the lock and `onus verify` is not done. No person takes
part: make each open choice, and write it with its reason in the PR.
- `onus` is `node scripts/onus.mjs`, run from the project root: look there first. Run `ls scripts/onus.mjs` before you say that the file is absent. Only when it is absent, use `node <dir>/scripts/onus.mjs`: `<dir>` is the plugin folder, two folders up from this file.
- Before the plan commit, change, stage or commit no file outside `acceptance/<sprint>/`. Do not do it to try a fix either.
- Work that you made for this request before the lock is not the work of the method. Discard only that work (revert your own changes). Do not keep it on another branch, and do not cherry-pick it after the plan commit. Changes that were in the tree before the request are not yours: do not discard them; stop and ask.

## Steps

1. **Branch.** Give the work a short name, `<sprint>` (lower case, no spaces). Make the branch
   `onus/<sprint>` from the base branch.
2. **Checks.** Write the checks from the request, before you design the work: "A check" below.
   Read the code only to learn how a user reaches the behaviour.
3. **Lock.** Run `onus lock <sprint> --tests "<test command>"`, or `--no-tests` when the project
   has none. When it refuses a check, correct the check and lock again. Commit
   `acceptance/<sprint>/` alone: the plan commit. A later criterion is a new check:
   `onus lock <sprint> --add <file>` adds it. Add `--confirm` to the lock when the person asked to
   see the checks first, or when the request is large or not clear: show the list that it prints
   to the person and stop. After the person's answer, run
   `onus lock <sprint> --confirmed "<the person's words>"`, then make the plan commit.
4. **Work.** Do the work in small commits after the plan commit. Do not edit a locked check.
5. **Verify.** Commit the work, then run `onus verify <sprint>`. Correct the work and run it again,
   until it passes. Then commit `evidence/<sprint>.md`.
6. **A wrong check.** Do not change the work to satisfy a wrong check. Run
   `onus lock <sprint> --void <file> --reason "<one line>"`, with `--replace <new file>` when a
   correct check can replace it, and commit `acceptance/<sprint>/` alone. The evidence lists each
   void. A check that passes and depends on time or on the machine is voided only with `--replace`. A check that the work cannot satisfy and that is not wrong: write `BLOCKED.md` in
   `acceptance/<sprint>/` (`criterion:`, `missing:`, `tried:`) and stop.
7. **Deliver.** Push and open a PR to the base branch. Its body has the last line of
   `onus verify`, what no check proves, each void with its reason, and each choice with its
   reason. Merge when you have the right and each status on the head commit is green. Else leave
   the PR open.
8. **Report.** The last line of `onus verify`, the link to the PR, the count of lines that no
   check proves, and each void.

## A check

- Write only in `acceptance/<sprint>/`: the request, word for word, in `REQUEST.md`.
- Write one check for each criterion, in a file named `<n>-<name>.<ext>`
  (`.mjs`, `.sh` or `.py`). A helper file's name starts with no digit.
- A check runs from the root of the repository; its first 5 lines can state
  another folder, `// cwd: lib`, and variables, `// env: PYTHONPATH=$ONUS_ROOT/lib`
  (`$ONUS_ROOT`: the root). It does not run the whole test command (`--tests`
  does). It passes with exit 0 and prints one line: the behaviour, in one
  plain sentence (`A wrong password shows "Wrong password".`).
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
- Check what a user can see, not the words or the structure that the work could choose.
- Write `COVERAGE.md`: one line for each sentence of the request that
  no check proves. `- not covered: <sentence>` when it has no check.
  `- not verified: <sentence>` when its check cannot see the real thing,
  for example a text check on a rule about a hosted service.

## The limit, and the options

The session that writes the checks also does the work, so a check can share a mistake with the
work. The lock proves that the checks came first and did not change; `onus ci` proves it again
where the session cannot edit it.

- `lead`: the full method. A subagent with no context from the work writes the checks, and
  the lead does the work. With a writer subagent too, it cost 4 to 6 times more. Use it only when a person asks for it.
- `spec`: the survey before a large project. `petition`: report a problem with Onus.
