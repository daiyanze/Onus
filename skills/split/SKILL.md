---
name: split
description: Turn one requirement or GitHub issue that is larger than one sprint into Onus sprints with locked checks that the person confirms once; use it for such a requirement or issue, or when a person asks to split work.
---

# Split: one requirement, many sprints, one confirmation

A large requirement in one sprint gives a large diff and loose checks. This skill cuts it into
sprints, writes and locks the checks of each, and asks the person one time. `onus` is the
command of the onus skill. The rules of a check are in "A check" of the onus skill.

## 1. Clarify

When the person made a brief with `/brief` (`.onus/<name>.brief.md`), run `onus brief --check <file>`
first; when it exits 1, stop and give its lines to the person. Use its Confirmed answers, and ask
only what the brief leaves open. Commit the brief with the plan file, and copy it to each sprint as
`acceptance/<sprint>/BRIEF.md` with the part for that sprint.

List the open points that change the design. When a choice changes what the person gets (a
behaviour, data or interface), ask it; do not write an assumption for it. The test is one
question: is the context enough to start the work? There is no limit on the number of
questions. Ask them in one message, each with a recommended answer, and stop until the answer.
When the answers leave the context not enough, ask again. Stop asking as soon as it is enough to
start. Write an assumption only for a choice that does not change what the person gets (a name,
a style, an internal detail). With no open point, skip the questions.

## 2. Split

- A sprint is one change that a user can observe and that can be accepted alone. Keep it to
  about 300 changed lines or less; cut a larger one again.
- For each sprint, write the sprints that it comes after (`after`), and if it can run in
  parallel with the others (`parallel`: yes or no).
- Give each sprint a short name (lower case, no spaces) and the epic a short name `<epic>`.

## 3. The plan file

Make the branch `sprint/<epic>` from the base branch. It holds the plan file
`.onus/<epic>.md`. The plan file is outside `acceptance/`, because `onus ci` reads each folder
of `acceptance/` as a sprint. It has:

- the requirement, word for word;
- the answers to the questions, or the assumptions;
- one table:

```markdown
| sprint | after | parallel | status | PR |
| --- | --- | --- | --- | --- |
| json-flag | – | yes | planned | – |
```

Status is one of `planned`, `locked`, `pass`, `blocked`, `capped`, `merged`. A sprint is `planned`
until the confirmation. Commit the plan file on `sprint/<epic>` and push it. Commit each later
status change of the plan file on `sprint/<epic>` too, not in a sprint worktree.

## 4. Checks and lock, for each sprint

The order for each sprint: checks → `onus lock --confirm` → the person confirms →
`onus lock --confirmed` → plan commit → push.

1. Make one git worktree for each sprint, with the branch `onus/<sprint>` from `sprint/<epic>`:
   `git worktree add <path> -b onus/<sprint> sprint/<epic>`. In one work tree, a sprint folder that
   is not committed follows a branch switch. Write this sprint's files only in its worktree (the
   guard hook refuses other paths before the plan commit).
2. The `checks` skill (`skills/checks/SKILL.md`) writes `acceptance/<sprint>/REQUEST.md` (the
   part of the requirement for this sprint), the checks and `COVERAGE.md`.
3. Run `onus lock <sprint> --tests "<test command>" --confirm` (or `--no-tests`). When the
   person gave other caps, add `--max-runs <n>`, `--max-minutes <n>` or `--max-tokens <n>`.
   Do not make the plan commit yet.

The sprint's PR goes to `sprint/<epic>`, not to the base. At the end, one PR goes from
`sprint/<epic>` to the base.

## 5. One confirmation

Show the person, in one message, the assumptions of step 1 and all the check lists: for each
sprint, its name, `after`, `parallel` and the list that `--confirm` printed. Then stop.

After the one answer, for each sprint, in its worktree:

1. Run `onus lock <sprint> --confirmed "<the person's words>"`.
2. Commit `acceptance/<sprint>/` alone: the plan commit.
3. Push `onus/<sprint>` after its plan commit, before any work.

A change asked for one sprint: in its worktree, correct its checks, run
`onus lock <sprint> --redo --tests "<test command>" --confirm` (the flags of its first lock), and
show only that sprint again. The other sprints keep their answer.

A wrong lock before its plan commit is pushed: correct it with `onus lock <sprint> --redo`; do not
rewrite the git history (no amend, no reset). Never force-push a plan commit that is pushed: a
wrong check after the push is voided (`onus void`, step 7 of the onus skill).

## Done

This skill does not do the work and does not open PRs. It ends when each sprint is locked,
confirmed and pushed, and the plan file says `locked` for each sprint (commit and push it on
`sprint/<epic>`). The work of each sprint goes through the onus skill, from step 5.
