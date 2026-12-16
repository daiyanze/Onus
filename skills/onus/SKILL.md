---
name: onus
description: Onus - proof of done for one request. Write a runnable check for each criterion, lock the checks before the work with `onus lock`, do the work, and `onus verify` runs them. Use when a person gives a request with `/onus`, or asks for work that must come with proof.
---

# Onus: proof of done

You do not say "done". A script runs each check and says it. Do every step, in order, for every
request, a small one too: work without the lock and `onus verify` is not done. No person takes
part: make each open choice, and write it with its reason in the PR.
- `onus` is `node scripts/onus.mjs`, run from the project root: look there first (`ls scripts/onus.mjs`). Only when it is absent, use `node <dir>/scripts/onus.mjs`: `<dir>` is the plugin folder, two folders up from the base directory of this skill (Claude Code shows it when the skill loads). Do not search the disk for it (no `find /`): ask, or say which path failed.
- Before the plan commit, change, stage or commit no file outside `acceptance/<sprint>/`, also not to try a fix.
- Work that you made for this request before the lock is not the work of the method: revert it. Do not keep it on another branch. Changes that were in the tree before the request are not yours: stop and ask.

## Steps

1. **Branch.** Give the work a short name, `<sprint>` (lower case, no spaces). Make the branch
   `onus/<sprint>` from the base branch.
2. **Checks.** Write the checks from the request, before you design the work: "A check" below,
   and the `checks` skill (`skills/checks/SKILL.md`) for the coverage list and tight checks.
   Read the code only to learn how a user reaches the behaviour.
   When the person made a brief with `/brief` for this request, copy it to `acceptance/<sprint>/BRIEF.md`
   (the lock refuses it when it is not complete), and write a check for each of its Evidence lines.
   A request larger than one sprint: the `split` skill (`skills/split/SKILL.md`) cuts it first.
   To run the whole flow with parallel workers, the `auto` skill (`skills/auto/SKILL.md`) does it.
3. **Lock.** Run `onus lock <sprint> --tests "<test command>"`, or `--no-tests` when the project
   has none. When it refuses a check, correct the check and lock again. Commit
   `acceptance/<sprint>/` alone (and the test files that it names): the plan commit.
   A later criterion is a new check: `onus lock <sprint> --add <file>`.
4. **Confirm (when asked).** Add `--confirm` to the lock when the person asked to see the checks
   first, or when the request is large or not clear: show the list that it prints to the person
   and stop. After the answer, run `onus lock <sprint> --confirmed "<the person's words>"`, then
   make the plan commit. When the person asks for a change, correct the checks and run
   `onus lock <sprint> --redo` with the flags of the first lock, then show the new list and stop.
5. **Work.** Do the work in small commits after the plan commit. Do not edit a locked check.
6. **Verify.** While you work, run a single check file (`node acceptance/<sprint>/<n>-<name>.mjs`)
   and the tests near the change, not `onus verify`. When they pass, commit the work and run
   `onus verify <sprint>` once. A fail: correct the work, then run it again. Exit codes: 0 pass,
   1 fail, 2 tamper, 3 blocked or capped (a cap of the lock is reached: stop and report). The Stop
   hook runs it again when you stop; after a pass, do not run it yourself.
   A sprint of an epic (the `split` skill): run `git fetch origin sprint/<epic>`, then
   `onus ci --base origin/sprint/<epic>`, not against the base branch.
7. **A wrong check.** Do not change the work to satisfy a wrong check. Run
   `onus void <sprint> <file> --reason "<one line>"`, with `--replace <new file>` when a correct
   check can replace it, and commit `acceptance/<sprint>/` alone. A check that passes (it depends
   on time or on the machine) is voided only with `--replace`. When the work makes a locked check
   of an earlier sprint fail for a good reason, void it in that sprint:
   `onus void <that sprint> <file> --reason "<one line>" --replace <new file>`, and commit
   `acceptance/<that sprint>/` alone. A check that the work cannot
   satisfy and that is not wrong: write `acceptance/<sprint>/BLOCKED.md` (`criterion:`,
   `missing:`, `tried:`) and stop.
   A conflict between two requirements is only a guess until the work proves it, and only a proved
   conflict is a criterion that the work cannot satisfy. Only a pair that the request does not decide
   and the work cannot meet can be a conflict: a pair that the request decides is a `resolved:` line
   (the checks skill), so follow the request. A requirement that names an input (a request, a flag,
   a value) decides that input over one that covers it only in general words ('every', 'all',
   'any'): write a `resolved:` line and follow the specific requirement. Otherwise do not settle it
   yourself (no "R4 wins", no "read as"). Lock the literal checks of both requirements, then try to
   make every check pass, the pair too: look for a reading that meets both requirements as written,
   each example in the request included. Block only when the work cannot make both checks of the pair pass, and you can name one
   input where the two requirements ask for two different results. Then do all the other work, write
   `BLOCKED.md` (`criterion:` both requirements, `missing:` a decision of the person on which one
   holds, `tried:` the input where they disagree) and stop. Never report done while a conflict is
   open. `BLOCKED.md` blocks only while a locked check fails: when every check and the tests pass,
   `onus verify` fails (exit 1), as the conflict is not real; remove `BLOCKED.md` and finish.
   A project test that asserts what a requirement forbids is not a conflict: the request decides.
   Correct that test to the request's words, name the test and the requirement in the report, and
   do not stop on it. Only two requirements of the request itself can conflict.
8. **Deliver.** Write the draft of `onus report <sprint>` to a file outside the work tree, fill each `<...>` (ship skill step 2), and run `onus report <sprint> --check <file> --body > <body>` until it exits 0.
   `<body>` is the PR body. Push and open the PR to the base branch with it
   (`gh pr create --body-file <body>`). The gate (`onus ci`) runs it all again in clean copies.
   Merge when you have the right and each status is green; else leave the PR open.
   The `ship` skill (`skills/ship/SKILL.md`) does this step: report, PR, CI, merge.

## A check

- Write only in `acceptance/<sprint>/`: the request, word for word, in `REQUEST.md`.
- One check for each criterion, in a file `<n>-<name>.<ext>` (`.mjs`, `.js`, `.cjs`, `.sh` or
  `.py`). A helper file's name starts with no digit; the lock holds it too.
- A check runs from the root of the repository. Its first 5 lines can state another folder,
  `// cwd: lib`, and variables, `// env: PYTHONPATH=$ONUS_ROOT/lib` (`$ONUS_ROOT`: the root).
- It passes only with exit 0 and some output: print one line, the behaviour in one plain
  sentence (`A wrong password shows "Wrong password".`). Its first comment lines say what it proves.
- A check can run a test file of the project: `// test: test/login.test.mjs` in its first 5
  lines. The lock holds the file's content; a change after the lock is tamper.
- It does not run the whole test command (`--tests` does), it needs no network and no secret,
  and it leaves no file behind.
- Each check must fail now for lack of the work, not for a setup error: run it.
- Check what a user can see, not the words or the structure that the work could choose.

## Tamper

`onus verify` and `onus ci` report tamper (exit 2) for: a check, helper or named test file
changed or deleted after the lock; a lock that changed after the plan commit; a plan commit
that holds work; work before the plan commit (a plan file in `.onus/` is not work); a deleted
project test or an added `skip`/`only` mark; a check that passes at the plan commit; a changed
test file that passes before and after the work. A locked check that no longer holds for a good
reason is retired by the owner in `acceptance/RETIRED.md`:
`- acceptance/<sprint>/<file>: <reason>`, or `- acceptance/<sprint>/: <reason>`.

## A separate author (only when a person asks)

The session that writes the checks also does the work, so a check can share a mistake with the
work. When a person asks for it, a subagent with no context from you writes the checks (give it
only the request, the repository path, `<sprint>` and "A check" above); you lock them and do
the work. It cost 4 to 6 times more in the bench, with no measured gain: it is not the default.
