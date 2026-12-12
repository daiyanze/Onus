# Epic: relock

## Requirement (word for word)

"Re-locking after the person asks for a change should not need a manual delete. Before the plan commit, `onus lock <sprint> --redo` (with the same flags as a first lock) replaces a lock that is not in a commit yet; after the plan commit it is refused. The `--confirm` message, the onus skill and the split skill tell the agent to use `--redo` instead of deleting LOCK.json. The checks skill says that `onus report` copies the test and none lines into the PR, instead of asking the agent to copy them."

## Assumptions (the recommended answers; the person did not answer yet)

1. `--redo` when the sprint has no lock: refused, with words that say to lock with no `--redo`. No lock is written.
2. `--redo` when `--confirmed` wrote CONFIRMED.md but the lock is in no commit: allowed. The old CONFIRMED.md is removed, so the new lock needs a new `--confirmed`.
3. The new lock is made only from the flags of the `--redo` call (`--tests`/`--no-tests`, `--confirm`, the caps). Nothing comes from the old lock. Each check must fail now, as at a first lock. When the redo is refused (a check passes now, a bad flag), the old lock stays as it was.
4. "In a commit" is the same rule as `--confirmed` uses: a commit in the history of HEAD adds the sprint's LOCK.json.
5. `--redo` with `--add` or `--confirmed`: refused.

## Sprints

| sprint | after | parallel | status | PR |
| --- | --- | --- | --- | --- |
| redo-flag | – | yes | merged | #438 |
| redo-skills | redo-flag | no | merged | #440 |
| report-copy | – | yes | merged | #439 |
