Plan `docs/plans/assurance-layer.md`, revision 10, "Status, size and records", items 1 and 2, as revision 11, part F, changes them.

1. `onus status` prints one line for each request of the current sprint branch: `not locked`, `locked`, `verified` or `merged`. Then it prints one line with the next action. It reads the branches, each `LOCK.json` and the evidence files. It writes no log file.
2. `onus status --all` prints one line for each sprint that has a lock in the work tree or at the head of a branch `onus/<sprint>`: its state, the result line of its evidence, and the reason of `BLOCKED.md` when there is one.
3. A session that starts on a sprint branch runs `onus status` first: `skills/onus/SKILL.md` says so, and stays at 80 lines at most.
4. In a fixture repository, a sprint stopped after the lock of its second request: `onus status` names that request and the next action, and `onus status --all` gives one line for each locked sprint, with the reason of a `BLOCKED.md`.

The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; `scripts/onus.mjs` stays at 360 lines at most. Each new rule has a test in `scripts/`.
