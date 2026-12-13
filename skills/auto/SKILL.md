---
name: auto
description: Take one requirement from the person to merged work with one confirmation, through split, parallel workers and ship; use it when a person gives a requirement for auto development, or asks to run the whole flow.
---

# Auto: one requirement to merged work

You are the orchestrator. The person answers one time; scripts decide the rest. `onus` is the
command of the onus skill. Workers do the work of each sprint; you own the PRs and the merges,
because a worker cannot wait for PR events. The Onus plugin can be outside the project:
`<plugin>` is the absolute path of the plugin folder (two folders up from this file), and you need
read access to the plugin folder too. Keep the logs outside the repository (`/tmp/onus-auto/`).

## 1. Split

Run the split skill (`skills/split/SKILL.md`): clarify, the sprints, the plan file
`.onus/<epic>.md`, one worktree for each sprint, one confirmation, and the plan commits pushed.
It ends when each sprint is locked. Write down the path of each worktree.

## 2. Workers

A sprint is ready when each of its `after` sprints is `merged` in the plan file. Before its
worker starts, merge the latest `sprint/<epic>` (with the earlier sprints) into its
`onus/<sprint>` worktree. For each ready sprint, start one worker in its worktree, in the
background (`run_in_background`, or `&` with the output file):

```sh
cd <worktree> && claude -p "<worker prompt>" --add-dir <plugin> --permission-mode <mode> \
  --max-budget-usd <n> --output-format json > <output file> 2>&1 &
```

- Poll each output file, or wait for the end event. Do not block on one worker while others
  can run. When the `after` order lets no sprints run in parallel, say so and run them in order.
- At most 3 workers at a time. The person can change this number, the mode and the budget.
- The output of each worker goes to a file outside the repository (`<output file>`), its report
  to `<report file>`, also outside; one of each for each sprint.
- A worker is a separate session in its worktree, so the Stop hook and the guard act in it.

The worker prompt (each `<...>` filled, with absolute paths; `-p` mode has no slash commands):

> You do sprint `<sprint>` in the worktree `<worktree>`. Read `<plugin>/skills/onus/SKILL.md` and
> do steps 5 to 7 only; read `<plugin>/skills/ship/SKILL.md` and do step 2 only. `onus` is
> `node <plugin>/scripts/onus.mjs`. Do the work in small commits. Run `onus verify <sprint>`
> until it passes or stops (exit 3: blocked or capped). Write the report with
> `onus report <sprint>` to `<report file>`, outside the repository, fill its slots, and run
> `onus report <sprint> --check <report file>` until it exits 0. Do not push or open a PR.

## 3. When a worker ends

You own steps 3 to 7 of the ship skill (`skills/ship/SKILL.md`).

1. Read `<report file>`. No report file: stop (step 6).
2. In the worktree, run `onus verify <sprint>` and `onus report <sprint> --check <report file>`
   yourself. Their exit codes say pass, not the worker's words.
3. Exit 0: run the interrogate skill (`skills/interrogate/SKILL.md`) unless it says to skip it.
   The adversary is `claude -p` with the brief of that skill and the flags of a worker, in a copy
   (`git worktree add --detach /tmp/onus-auto/<sprint>-adv onus/<sprint>`; remove it after).
   Verify each finding by that skill. A kept finding: add its check with
   `onus lock <sprint> --add <file>`, commit it, send the worker back with it (or fix it
   yourself), then do item 2 again. Each run of `onus verify` counts toward the cap of the lock.
4. Still exit 0: push `onus/<sprint>`, open the PR to `sprint/<epic>` with the report and the
   `onus verify` report, and wait for the PR events (ship step 4). Merge by the ship rule
   (ship step 5), then set the status `merged` in the plan file (ship step 6).
5. Exit 3 (blocked or capped): open no PR. Set the status `blocked` or `capped` in the plan
   file, and give the report to the person. The sprints that come after it wait.
6. Exit 1 or 2: open no PR, set no `pass`, and give the report and the verify output to the
   person; the sprints after it wait.
7. Start the next ready sprints (step 2).

## 4. Progress

- After each sprint ends, post one line in the form of ship step 6:
  `<sprint>: <result>, <passed>/<total> checks, <runs> runs, <minutes> min, PR #<n>`.
- At the end, post the epic table of ship step 7 and at most 3 lines of what the person must
  do (or "Nothing"). When each sprint is merged, open the epic PR to the base by ship step 7.
- Numbers come only from the scripts (`onus verify`, `onus report`), never from a worker's
  words or its JSON output.

## 5. Resume

On a restart, read `.onus/<epic>.md` and the state of each sprint: its `LOCK.json`, the result of
`onus verify <sprint>`, its `BLOCKED.md` and the state of its PR. Go on from the first step that
is not done. Do not do a finished sprint again (a sprint that is `merged` or has a green PR).

## 6. Stop

Stop and report to the person when:

- a sprint is blocked or capped and nothing else can run;
- a worker exits with no report file;
- the person says stop: stop the workers that you started, and open no new PR.

Never raise a cap: not the caps of a lock, not the budget, not the number of workers. Do not
edit a locked check, a lock or a test of a worker's sprint. The report is the epic table, the
reports of the stopped sprints, and at most 3 lines of what the person must do.

## 7. Clean up

After the epic PR merges, remove each sprint worktree (`git worktree remove <worktree>`) and
delete each merged `onus/<sprint>` branch, local and remote (`git push origin --delete`). Keep the
logs outside the repository and tell the person where they are.

## Done

Each sprint is merged into `sprint/<epic>`, the epic PR is merged by the ship rule and the
worktrees are removed; or you stopped and reported by step 6.
