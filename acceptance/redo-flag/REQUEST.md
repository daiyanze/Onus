Re-locking after the person asks for a change should not need a manual delete. Before the plan commit, `onus lock <sprint> --redo` (with the same flags as a first lock) replaces a lock that is not in a commit yet; after the plan commit it is refused. The `--confirm` message, the onus skill and the split skill tell the agent to use `--redo` instead of deleting LOCK.json. The checks skill says that `onus report` copies the test and none lines into the PR, instead of asking the agent to copy them.

This sprint (redo-flag) is the script part: the `--redo` flag of `onus lock` and the `--confirm` message. The onus skill and the split skill are the sprint redo-skills; the checks skill is the sprint report-copy.

Assumptions (from .onus/relock.md on sprint/relock):
1. `--redo` when the sprint has no lock: refused, with words that say to lock with no `--redo`. No lock is written.
2. `--redo` when `--confirmed` wrote CONFIRMED.md but the lock is in no commit: allowed. The old CONFIRMED.md is removed, so the new lock needs a new `--confirmed`.
3. The new lock is made only from the flags of the `--redo` call. Each check must fail now, as at a first lock. When the redo is refused, the old lock stays as it was.
4. "In a commit": a commit in the history of HEAD adds the sprint's LOCK.json (the rule of `--confirmed`).
5. `--redo` with `--add` or `--confirmed`: refused.
