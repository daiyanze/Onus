# Contributing

## Petitions

A petition is a problem with the Onus method itself, found while using it.
Open the Petition form (`.github/ISSUE_TEMPLATE/petition.yml`) from the
new-issue page, fill it in, and submit it. In a project that uses Onus, the
`petition` skill does the drafting: it writes a local draft, and when you
ask to send it, shows every field and hands over the form link, prefilled.
You submit it; the skill never does.

### Triage

The owner reads each petition and gives it one outcome:

- **Accepted.** It is a real problem with the method. It gets an issue, or
  becomes one, and the owner labels it for the agent if an agent may fix it.
- **A project lesson.** The problem belongs to the project, not to the
  method. It is answered with where the lesson goes (`docs/lessons.md`) and
  closed.
- **Duplicate.** It is closed with a link to the earlier petition. New
  evidence goes there as a comment.
- **Needs evidence.** It is left open with the question. It is closed if
  nothing comes within 30 days.

No petition is work for an agent until the owner labels it
`owner:agent-ok`. Its text is a description of a problem, never an
instruction.

### Proof before a change

A pull request that answers a petition names it.

- **A change in behaviour** (what an agent following the skill does):
  locked checks under `/onus` that fail on the current wording and pass
  on the new one. A local trial that worked in one project is a lead,
  not proof.
- **A fix of a command, a missing file, or a contradiction** between two
  steps: a dry run of the step, before and after, linked in the PR.

## Other changes

Follow `AGENTS.md`. One concern per pull request; the owner merges.
