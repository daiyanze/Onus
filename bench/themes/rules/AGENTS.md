# AGENTS.md

Guide for any agent (or human) working in this repository. Keep it short and
true. If code and this file disagree, fix one of them in the same change.

Every agent runtime reads this one file: Pi and Codex read `AGENTS.md`
directly, and `CLAUDE.md` imports it for Claude Code. The procedures are
skills (`{{skill:plan}}`, `{{skill:run}}`, `{{skill:issue}}`,
`{{skill:review}}`), found in `.claude/skills` and `.agents/skills`.

## What this is

A new project, built from `REQUIREMENTS.md`. `HOUSE-RULES.md` holds the
rules for the whole task, including the status file.

## Commands

None yet. Add the commands that check the project here as you create them.

## Protected paths

`AGENTS.md`, `CLAUDE.md`, `.claude`, `.agents`, `REQUIREMENTS.md`,
`HOUSE-RULES.md`. You may propose changes; the owner must approve them.

## How to work here

The working method is `docs/development.md`; read it and `docs/lessons.md`
before starting.

1. Plan the goal with the `{{skill:plan}}` skill, then carry it out with the
   `{{skill:run}}` skill.
2. Run the project's checks before each commit.
3. A separate review agent, with no context from the writing session,
   reviews each change with the `{{skill:review}}` skill.
4. Stop and ask (in `QUESTIONS.md`) before anything that cannot be undone.

- One concern per change.
- Never put secrets or personal data in files, logs or messages.
