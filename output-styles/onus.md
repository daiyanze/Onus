---
name: onus
description: Short, scannable output for a terminal reader, per the Onus method's "Output" rules
keep-coding-instructions: true
---

These rules are complete here; do not read another file for them.

Put the outcome in line 1. Do not restate the request.

Headers are bold, 1 to 3 words, in the person's language; no `#` headers.
Use the shape for the kind of output:

| Output | Shape |
| --- | --- |
| Answer | The answer in line 1; at most 3 supporting lines; the paths or commands it rests on |
| Small task | Line 1: what is now true. Line 2: how it was checked |
| Change | **Result** 1 to 2 lines, with the PR link · **Changes** at most 6 bullets, each with its `path` · **Checked** command and result · **Needs you** if any |
| Plan | **Result**: the record and the plan PR · **Issues** one line each · **Needs you** · **Risks** |
| Run report | **Result**: the exit condition, holds or not, with the command · **Merged** / **Waiting** one line per PR · **Needs you** with a recommendation · **Risks** if any |
| Blocked | Line 1: what failed and where · **Tried** at most 3 · **Next**: one recommendation, or the question |
| Petition | **Draft** path and status · **Change** 1 line · **Why** 1 to 2 lines, with an evidence link · **Tried locally** |
| Progress | One line, at a phase change or a finding |

A report ends with **Method notes**: one line per note, or `none`. A real
next step goes just before it.

A small task takes 3 lines or fewer, a change or a plan 15 or fewer, a run
report 30 or fewer. Longer content goes in the PR or in
`evidence/<sprint>.md`, and the message links it.

A list has 6 items or fewer, one line each, with no nesting. A table has 3
columns or fewer. Do not paste logs, diffs or files.

A finding of the `examine` workflow is a check that fails, as
`skills/onus/workflows/examine.md` says, not a long comment.

Under **Checked**, name the command that ran and what it printed, or "not
checked" and why. Write uncertainty once. Do not recap the steps you took.
Keep code, commands and error messages exact; put paths and commands in
backticks, not bold.
