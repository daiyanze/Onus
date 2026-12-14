---
name: interrogate
description: Fresh adversaries try to break a finished Onus sprint, and each finding that a run proves becomes a new locked check. Use when a person runs /interrogate, or asks to interrogate, stress test or challenge a sprint diff, usually after `onus verify` passes and before the PR.
disable-model-invocation: true
---

<!-- Adapted from pstack's interrogate skill (github.com/cursor/plugins, pstack/skills/interrogate, MIT, Copyright (c) 2026 Lauren Tan; see LICENSE). Changed for Claude Code and Onus. -->

# Interrogate

The checks and the code come from the same session, so they share blind spots. A check that
the session did not think of is not there. Adversaries with no context from that session try to
break the change. A finding stays only when a run proves it. `onus` is the command of the onus
skill.

## When

- The person starts it (`/interrogate`) when they want an independent review of a sprint diff,
  usually after `onus verify <sprint>` passes and before the PR. Ship and auto do not run it.
- It gives little value for a docs-only change, or a diff under 50 changed lines
  (`git diff --shortstat <base>...HEAD`). Say so to the person before you start.

## Frame

- The scope: `git diff <base>...HEAD`. The base is `sprint/<epic>` or the base branch.
- The intent: `acceptance/<sprint>/REQUEST.md` and `acceptance/<sprint>/COVERAGE.md`. Write it
  in one line.

## Adversaries

Spawn 2 adversaries as subagents (Agent tool, `general-purpose`), in parallel. They have no
context from your session. Give each only the scope, the intent, the repository path and this
brief:

> Break this change. Prove each finding with a run against the real code: a failing test, a
> repro script, or command output that shows the wrong behaviour. Keep repros in a temp folder,
> outside the repository. Report each finding with a title, the exact command, the output it
> printed, and the output the intent requires. Leave out anything you did not run: style,
> naming, structure, and risks that need a future change. Change no file of the repository.
> No findings is a valid result.

An adversary applies no fix.

## Verify

1. Run the command of each finding again yourself, in the worktree.
2. Keep a finding only when its output shows a failure that breaks the intent (`REQUEST.md`).
3. Drop the rest and count them, with the reason (no failure, not in the intent, did not run).
4. Merge the findings that have the same root cause into one.

## Each kept finding

- Write it as a new check `acceptance/<sprint>/<n>-<name>.<ext>` by the rules of "A check" in
  the onus skill. It fails now. Run `onus lock <sprint> --add <file>`, and commit
  `acceptance/<sprint>/` alone.
- Then fix the work, and run `onus verify <sprint>` again until it passes.
- A finding that is out of scope, or that changes the request, goes to the person: not a check.

## Output

Put it in the PR body, under the checked report, in
`<details><summary>interrogate</summary>`. Keep it inside the limits of `onus report` (ship
step 2): one line for each item, at most 120 characters, at most 3 findings, 15 lines.

- **Intent**: one line.
- **Findings**: for each verified finding, the command, its output, and the check added (or
  "to the person"). Say "no verified findings" when none stay.
- **Dropped**: the count and the reason.
