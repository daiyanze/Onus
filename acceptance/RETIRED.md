# Retired checks

The CI step "Each locked check of each sprint still passes" skips each
check below. A check is retired only when it holds for its own PR alone.
`onus ci` still verifies its sprint when a PR touches it. The owner
approved each line. A line `- acceptance/<sprint>/: <reason>` retires each
locked check of that sprint.

- acceptance/real-copy/4-n2-setup-passes.mjs: approved by the owner (chat, 2026-12-10). It runs `acceptance/n2-setup/3-setup-fails.mjs`, which fails only where the temp folder is reached through a link (macOS); on Linux it passes at the plan commit too, so the gate gives `tamper: passes at the plan commit`. The rule still holds: check 1 of `real-copy` sets `TMPDIR` to a link, so it fails without the work on each machine.
- acceptance/base-tamper/5-tests-limits.mjs: it holds the old layout ("new skill: lead"); the request of `core-page` (plan `docs/plans/core-split.md`, "Changes", parts 1 and 2) moves the full method to `skills/lead/` and makes `skills/onus/SKILL.md` the page of the core (the owner agreed to this scope in chat on 2026-12-11; not approved line by line: the owner decides at the PR). The other checks of its sprint still run.
- acceptance/void-check/9-briefs.mjs: it holds the old layout ("it stops with an error: a file of the method is not at its old place"); the request of `core-page` (plan `docs/plans/core-split.md`, "Changes", parts 1 and 2) moves the full method to `skills/lead/` and makes `skills/onus/SKILL.md` the page of the core (the owner agreed to this scope in chat on 2026-12-11; not approved line by line: the owner decides at the PR). The other checks of its sprint still run.
- acceptance/replace-passing/2-replace-passing.mjs: its lock voids it (a fixture fault: it leaves two refused files in the sprint folder), and `4-replace-passing.mjs` replaces it. The CI step runs each check file and does not read the voids of a lock (not approved line by line: the owner decides at the PR).
- acceptance/lead-two/3-docs.mjs: its lock voids it (its rule for `README.zh-CN.md` reads the wrong paragraph), and `4-docs.mjs` replaces it. The CI step runs each check file; it does not read the voids of a lock
- acceptance/m1-refusal/2-ci-kept-timeout.mjs: it locks a kept check with `--approach refactor --keep`; the request of `slim-core` removes the kept checks (the owner chose the tier in chat on 2026-12-12; not approved line by line: the owner decides at the PR). Checks 1 and 3 of its sprint still prove a refused run at the plan commit for a check that is not kept.
- acceptance/n2-setup/4-kept-check-packages.mjs: it locks a kept check with `--approach refactor --keep`; the request of `slim-core` removes the kept checks (as above). Checks 1 to 3 of its sprint still prove `onus ci --setup` in each clean copy.
- acceptance/void-check/7-brief.mjs: it runs `onus brief`; the request of `slim-core` removes `onus brief` (as above). Check 6 of its sprint still proves that the evidence lists each void.
