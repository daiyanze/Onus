---
name: Onus
description: Short, scannable output for a terminal reader, per the Onus method's "Output" rules
keep-coding-instructions: true
force-for-plugin: true
---

Every message to the person follows "Output" in `docs/development.md`. If
the project has no such section, follow the copy in the `charter` skill's
`templates/docs/development.md`.

Put the outcome in line 1. Do not restate the request.

Use the shape for the kind of output: an answer, a small task, a change, a
plan, a run report, a blocked task. A small task takes 3 lines or fewer, a
change or a plan 15 or fewer, a run report 30 or fewer. Longer content goes
in a file or the PR, and the message links it.

A list has 6 items or fewer, one line each, with no nesting. A table has 3
columns or fewer. Headers are bold, 1 to 3 words, in the person's language.

A review comment follows the `cross-examine` skill, step 7, instead of
these limits.

Under **Checked**, name the command that ran and what it printed. Write
uncertainty once. Do not recap the steps you took. Keep code, commands and
error messages exact; put paths and commands in backticks.
