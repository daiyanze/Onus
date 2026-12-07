# M1 replay (#351)

Plan revision 12, part B, item 9. A measure, one time. No rule changes from these numbers.

sprints: 59
red: 0
green: 57
could not run: 2
minutes: 8.1

## Method

- The sprints: each sprint with a lock and an evidence file first added in a commit that holds its `LOCK.json` (as `acceptance/m1-replay/lib.mjs` finds them), on the history of `88dfa61`.
- For each sprint: a `git worktree` of the commit that first holds its evidence ("done"). Each file of the work (the diff from the plan commit, the commit that adds its `LOCK.json`, to "done", with no `acceptance/`, `evidence/` and `notes/`) is put back to the plan commit; a file that the work added is removed. This is `sprintWork` and `fileUnits` of `scripts/onus-probe.mjs`.
- The test command of the lock at "done" runs one time, with a limit of 10 minutes. Exit 0 is green (the tests do not see the removed work). Another exit is red. A red result gets one more run of the unchanged "done" commit as a control.
- `node_modules` is a link to the packages of the current head. Each era has the same packages (`markdown-it` and `yaml` in `devDependencies`), so no copy needed its own install.
- Four sprints ran at a time. The minutes are the wall time of the whole replay. The script is not committed.

## Results

| Sprint | Result | Done | Plan | Files of the work | Seconds | Reason |
|---|---|---|---|---|---|---|
| a1-runtimes | could not run | - | - | - | - | its lock has no test command (no tests field in the lock of that time) |
| a1-skill | could not run | - | - | - | - | its lock has no test command (no tests field in the lock of that time) |
| a1-ci | green | aed49b2 | 1aa6eaf | 4 | 17 | - |
| a1-status | green | 81bc0ca | 88e3b77 | 1 | 20 | - |
| a2-evidence | green | e405821 | 78455e0 | 3 | 20 | - |
| a2-plan-proof | green | 75fcb53 | 47cf651 | 1 | 21 | - |
| a2-coverage | green | b77686f | c41174d | 3 | 23 | - |
| a2-no-skip | green | 295564d | 2680609 | 3 | 23 | - |
| a2-skill | green | 84d14c5 | 04a1539 | 2 | 23 | - |
| a3-room | green | 8f5f2be | b430445 | 5 | 23 | - |
| a3-marks | green | 119a6db | a71e278 | 1 | 25 | - |
| a3-pictures | green | 8545132 | 2ff3564 | 2 | 25 | - |
| a3-bugfix | green | 28fd88a | fbb37da | 3 | 26 | - |
| a3-examine | green | bd32333 | 52bde39 | 3 | 26 | - |
| a3-hook | green | 5f24b74 | 1c59408 | 4 | 26 | - |
| a3-note | green | 5d24d18 | 10f959c | 3 | 26 | - |
| a3-tokens | green | 309be56 | 338cafe | 4 | 26 | - |
| a3-spec | green | 48b0d9d | 00e4614 | 4 | 25 | - |
| a3-workflow | green | 10579ff | 477de0f | 4 | 24 | - |
| a5-removes | green | d904251 | 22dd995 | 1 | 24 | - |
| a5-cut | green | 702bbbc | 7f09484 | 50 | 23 | - |
| a5-readme | green | 232155f | fa588f9 | 2 | 15 | - |
| a4-theme | green | 804d7c9 | 8e6c3ca | 24 | 15 | - |
| a4-arms | green | d432c52 | 4625e94 | 16 | 13 | - |
| b249-symlink | green | 1a2e821 | d6f2cbc | 8 | 13 | - |
| plan-r8 | green | ca2eee0 | f346f72 | 1 | 13 | - |
| p1-retire | green | 0d90206 | ce591f5 | 1 | 13 | - |
| p1-approaches | green | 944cf51 | 6a79b58 | 4 | 13 | - |
| p1-opened | green | bc65f07 | 1b88e93 | 2 | 14 | - |
| p1-call | green | 206c0e9 | d955c3b | 3 | 14 | - |
| p2-uses | green | 5e0d49d | b893e23 | 3 | 15 | - |
| p2-reply | green | c4e3129 | 721a6d7 | 9 | 15 | - |
| p3-root-cause | green | 3b44f43 | 7bbed4e | 3 | 15 | - |
| p3-refactor | green | 17c6fa4 | 36625ae | 7 | 15 | - |
| p3-investigate | green | 37c729a | a9f2e01 | 2 | 23 | - |
| p4-perf | green | 4bffa7b | c1b413e | 2 | 23 | - |
| p4-prototype | green | 267a750 | c23a6fa | 2 | 23 | - |
| p4-no-fit | green | 8c2f3a2 | b4c3b9c | 6 | 23 | - |
| w1-plan | green | 8c7e324 | 157da6e | 1 | 26 | - |
| w1-tokens | green | 339c224 | 5ca9f64 | 4 | 26 | - |
| w1-writer | green | 2879eca | 29cf25b | 5 | 26 | - |
| n1-chain | green | 528733d | 9da27ad | 7 | 26 | - |
| n1-result | green | eb7555b | 22c68e3 | 6 | 36 | - |
| n1-states | green | 79ebbbd | 0813b9a | 3 | 41 | - |
| n1-run | green | cddc846 | 6384b70 | 6 | 45 | - |
| n2-setup | green | 613f924 | bddec0c | 8 | 47 | - |
| n2-tests | green | 6e07b42 | e83b66c | 4 | 49 | - |
| n2-probe | green | a19906c | b02740c | 4 | 56 | - |
| n2-blocks | green | c84f53d | 6d4e051 | 3 | 59 | - |
| n2-gate | green | f0f908e | 37bc028 | 5 | 63 | - |
| g3-records | green | 2eb7af9 | 4f47d50 | 2 | 63 | - |
| g3-status | green | 5995a95 | 93436fb | 4 | 64 | - |
| g3-size | green | d49c1c2 | c6044ba | 3 | 67 | - |
| g1-levels | green | 37aa8de | b87571a | 4 | 70 | - |
| g2-examine | green | d766374 | 84ef26c | 5 | 72 | - |
| readme-look | green | 423aad5 | b3b4634 | 2 | 72 | - |
| readme-entry | green | 58df520 | 593ec85 | 3 | 70 | - |
| trial-b-design | green | dc1c8cd | 135c817 | 5 | 67 | - |
| claude-confirmed | green | 1d4749e | 1a41b7c | 4 | 55 | - |

## What the numbers say

- Each sprint that could run is green: with its work put back to the plan commit, the test command of that time passes.
- The work of 28 of the 57 sprints that ran changes or adds a `*.test.mjs` file. The replay puts back those test files too, so the tests that would see the work go with it. The other 29 add no project test; their proof is the locked checks only.
- The control run did not occur, because no sprint was red.
