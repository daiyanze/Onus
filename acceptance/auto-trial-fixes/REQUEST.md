Fixes from a real `auto` run on the owner's Mac in a throwaway repo, where the Onus plugin lived in a different directory (~/onus-dev) than the project. Change only skill wording (skills/*/SKILL.md) plus README/AGENTS if a listed fact there changes. English, ASD-STE100 style, short. Keep each SKILL.md under ~100 lines.

checks skill:
1. Before lock, prove each check passes on a correct implementation (a scratch or throwaway implementation in a temp copy, then discard it) as well as fails now. In the trial, a check expected 7 chars for "日本語 ok" (it has 6) and was only fixed later by void --replace.
2. When an edge case is unclear, ask the person; do not mark it `none` in COVERAGE.md just to move on (`none` only for things that truly cannot be checked, with reason).

split skill:
3. State the exact order: write checks -> lock (with --confirm if the person confirms) -> person confirms -> `--confirmed` -> plan commit -> push. If the lock is wrong before the plan commit is pushed, use `onus lock --redo` (exists) instead of rewriting git history; never force-push a pushed plan commit.
4. Status updates to the plan file `.onus/<epic>.md` are committed on branch `sprint/<epic>` (the epic branch), not in a sprint worktree.
5. Clarify: the orchestrator in the trial asked nothing and wrote assumptions. Make it clear: if a choice changes what the person gets, ask (no question limit); write an assumption only for choices that do not change the outcome, and list the assumptions for the person at confirm time.

auto skill:
6. Skill and script paths: the Onus plugin may live outside the project. Workers get absolute paths to the onus skills and scripts/onus.mjs, and `--add-dir <onus plugin dir>` on `claude -p`. The orchestrator also needs that dir readable.
7. Launch workers in the background (e.g. `run_in_background` or `&` with output file) and poll the output file / wait; do not block on one worker when others can run.
8. Before a dependent sprint's worker starts, merge the latest `sprint/<epic>` (with the earlier sprints merged) into its `onus/<sprint>` branch/worktree.
9. The orchestrator re-runs `onus verify` AND `onus report <sprint> --check` itself; it does not trust the worker's claim.
10. Resume rule: on restart, read `.onus/<epic>.md`, each sprint's state (LOCK.json, verify result, BLOCKED.md, PR state) and continue from the first unfinished step; do not redo finished sprints.
11. Cleanup at the end: remove sprint worktrees and merged `onus/<sprint>` branches (local and remote) after the epic PR merges; keep logs outside the repo (e.g. /tmp/onus-auto/) and tell the person where.
12. If dependencies allow no parallel work, say so in progress, run in order.

ship skill:
13. "Green" when the repo has no CI or no required checks: the orchestrator's own `onus verify` pass + project tests pass counts as green; say in the PR that no CI ran. When there is CI, subscribe/wait for its checks.
14. Merge method: use a merge commit (`merge_method=merge`) unless the repo allows only another method.
