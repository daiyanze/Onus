---
name: correct
description: Find the mistakes that agents repeat in this repository and make each one impossible, with architecture, types, a lint or a test before docs. Each fix is an Onus sprint whose locked check replays a real past mistake. Use for /correct, or each time the person corrects the same mistake again.
disable-model-invocation: true
---

<!-- Adapted from pstack's correct skill (github.com/cursor/plugins, pstack/skills/correct, MIT, Copyright (c) 2026 Lauren Tan; see LICENSE). Changed for Claude Code and Onus. -->

# Correct

The person corrects agents in this repository for the same mistakes. Change the repository so
that the next agent cannot make them.

Think of each contributor as an agent that sees only the files it opened, copies the nearest
example, and takes the shortest path that compiles. A change that looks right from one file must
be right for the whole repository.

## Find the mistake classes

Read the recent commits, reverts, PR review comments (`gh api repos/<o>/<r>/pulls/<n>/comments`),
`CLAUDE.md`, `AGENTS.md`, and comments that explain a workaround. Group the mistakes into
classes. A class counts when it happened two times. Keep the commit or comment of each case.

## Fix each class at the highest level that works

1. **Architecture.** One owner for each piece of state, one way for each task. Hide internals so
   that the wrong import fails. One source of truth in place of lists synced by hand. Delete old
   ways and dead code that an agent would copy.
2. **Types**, so that the bad state cannot be written. When bad code still compiles, a **lint or
   CI check** whose error names the file, type or function to use. When the pattern is already
   common, fail only when a change adds more of it.
3. **A test of the behaviour.** Fix or delete a test that passes when its behaviour breaks, or
   that fails when only the internals change.
4. **Docs or agent rules, last**, only for a judgment call: nothing fails when an agent skips them.

## Each fix is an Onus sprint

Do the most frequent classes now, one sprint each (`/onus`, branch `onus/correct-<class>`):

- The check replays a real past mistake: it puts the bad code from the old commit into a temp copy
  (`git worktree add` or `mkdtemp`), runs the new lint, type check or test there, and passes only
  when that run fails with the error that names the fix. Today the run passes, so the check fails
  now, as the lock wants. Remove the temp copy at the end.
- A second check runs the same command on the clean tree and wants it to pass, so the rule does
  not break good code. Use the same command locally and in CI.
- An exception goes on its line with a reason, an expiry date and the person's approval.

## Keep the rule table

Keep a table in `AGENTS.md` (or `CLAUDE.md`): each rule and what enforces it (the lint, the type,
the test, or "docs only"). When the person corrects you, fix the mistake and add the rule. When the
rule was already there with nothing to enforce it, that is a repeat: fix it at the highest level
in the same change. Remove a rule when its mistake can no longer happen.

## Report

Each class with its evidence (commits, comments), the level you chose and why a higher level did
not work, and the sprint or PR of each fix.
