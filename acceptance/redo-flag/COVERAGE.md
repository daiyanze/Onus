# Coverage: redo-flag

- before the plan commit, `onus lock <sprint> --redo` with the flags of a first lock replaces the lock: a corrected, added or removed check, and the new flags only | check 1-redo-replaces.mjs
- after the plan commit, `--redo` is refused with words that name the plan commit; LOCK.json does not change | check 2-redo-refused-after-plan.mjs
- `--redo` with no lock is refused and writes no lock | check 3-redo-no-lock.mjs
- a refused `--redo` (a check passes now, a bad cap) keeps the old lock and CONFIRMED.md; a made `--redo` removes the old CONFIRMED.md, and `--confirmed` works again | check 4-redo-refused-keeps-lock.mjs
- `--redo` with `--add` or `--confirmed` is refused; the usage line names `--redo` | check 5-redo-alone.mjs
- the `--confirm` message tells the agent to use `--redo`, not to delete LOCK.json | check 6-confirm-message.mjs
- a lock with no `--redo` on a locked sprint is still refused; lock, `--add`, `--confirm`, `--confirmed`, verify, ci, void and the hooks keep their behaviour | test scripts/onus.test.mjs, scripts/onus-flow.test.mjs, scripts/onus-ci.test.mjs (npm test)
- the words of the refusals are clear to an agent | none: a taste; the checks hold only the key words
