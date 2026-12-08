# M1 replay (#351)

Plan revision 12, part B, item 9. A measure, one time. No rule changes from these numbers.

sprints: 59
red: 26
green: 31
could not run: 2
minutes: 13.5

## The question

Do the project tests of the time see the removed work of a sprint? If they do (red), the history checks repeat what the project tests already prove for that sprint. If they do not (green), only the sprint's locked checks see its work.

## Method

- The sprints: each sprint with a lock and an evidence file first added in a commit that holds its `LOCK.json` (as `acceptance/m1-replay/lib.mjs` finds them), on the history of `88dfa61`.
- For each sprint: a `git worktree` of the commit that first holds its evidence ("done"). The work is the diff from the plan commit (the commit that adds its `LOCK.json`) to "done", with no `acceptance/`, `evidence/` and `notes/`, as `sprintWork` of `scripts/onus-probe.mjs` takes it.
- Each file of the work that is not a test file is put back to the plan commit; a file that the work added is removed (as `fileUnits`). Test files stay at "done": files under a `test/` folder (`bench/test/` too) and files named `*.test.*` or `*.spec.*`. A sprint that changed only test files could not run, with the reason "only tests changed".
- The test command of the lock at "done" runs one time, with a limit of 10 minutes. Exit 0 is green. Another exit is red. Each red result gets one more run of the unchanged "done" commit as a control: each control passed, so each red comes from the removed work.
- `node_modules` is a link to the packages of the current head. Each era has the same packages (`markdown-it` and `yaml` in `devDependencies`), so no copy needed its own install.
- Four sprints ran at a time. The minutes are the wall time of this replay, the control runs included. The script is not committed.

## Results

| Sprint | Result | Done | Plan | Files put back | Test files kept | Failing tests | Control | Seconds | Reason |
|---|---|---|---|---|---|---|---|---|---|
| a1-runtimes | could not run | - | - | - | - | - | - | - | its lock has no test command (no tests field in the lock of that time) |
| a1-skill | could not run | - | - | - | - | - | - | - | its lock has no test command (no tests field in the lock of that time) |
| a1-ci | red | aed49b2 | 1aa6eaf | 3 | 1 | 1 | pass | 13 | - |
| a1-status | green | 81bc0ca | 88e3b77 | 1 | 0 | - | - | 30 | - |
| a2-evidence | red | e405821 | 78455e0 | 2 | 1 | 1 | pass | 31 | - |
| a2-plan-proof | green | 75fcb53 | 47cf651 | 1 | 0 | - | - | 32 | - |
| a2-coverage | green | b77686f | c41174d | 3 | 0 | - | - | 30 | - |
| a2-no-skip | green | 295564d | 2680609 | 3 | 0 | - | - | 30 | - |
| a2-skill | green | 84d14c5 | 04a1539 | 2 | 0 | - | - | 27 | - |
| a3-room | red | 8f5f2be | b430445 | 4 | 1 | 1 | pass | 13 | - |
| a3-marks | green | 119a6db | a71e278 | 1 | 0 | - | - | 30 | - |
| a3-pictures | green | 8545132 | 2ff3564 | 2 | 0 | - | - | 31 | - |
| a3-bugfix | green | 28fd88a | fbb37da | 3 | 0 | - | - | 31 | - |
| a3-examine | green | bd32333 | 52bde39 | 3 | 0 | - | - | 31 | - |
| a3-hook | green | 5f24b74 | 1c59408 | 4 | 0 | - | - | 31 | - |
| a3-note | green | 5d24d18 | 10f959c | 3 | 0 | - | - | 30 | - |
| a3-tokens | green | 309be56 | 338cafe | 4 | 0 | - | - | 29 | - |
| a3-spec | green | 48b0d9d | 00e4614 | 4 | 0 | - | - | 30 | - |
| a3-workflow | green | 10579ff | 477de0f | 4 | 0 | - | - | 31 | - |
| a5-removes | green | d904251 | 22dd995 | 1 | 0 | - | - | 31 | - |
| a5-cut | red | 702bbbc | 7f09484 | 42 | 8 | 1 | pass | 17 | - |
| a5-readme | green | 232155f | fa588f9 | 2 | 0 | - | - | 19 | - |
| a4-theme | green | 804d7c9 | 8e6c3ca | 22 | 2 | - | - | 18 | - |
| a4-arms | green | d432c52 | 4625e94 | 10 | 6 | - | - | 18 | - |
| b249-symlink | red | 1a2e821 | d6f2cbc | 7 | 1 | 1 | pass | 17 | - |
| plan-r8 | green | ca2eee0 | f346f72 | 1 | 0 | - | - | 17 | - |
| p1-retire | green | 0d90206 | ce591f5 | 1 | 0 | - | - | 17 | - |
| p1-approaches | red | 944cf51 | 6a79b58 | 3 | 1 | 1 | pass | 16 | - |
| p1-opened | red | bc65f07 | 1b88e93 | 1 | 1 | 1 | pass | 17 | - |
| p1-call | red | 206c0e9 | d955c3b | 2 | 1 | 3 | pass | 17 | - |
| p2-uses | red | 5e0d49d | b893e23 | 2 | 1 | 1 | pass | 18 | - |
| p2-reply | red | c4e3129 | 721a6d7 | 8 | 1 | 3 | pass | 18 | - |
| p3-root-cause | green | 3b44f43 | 7bbed4e | 3 | 0 | - | - | 18 | - |
| p3-refactor | red | 17c6fa4 | 36625ae | 6 | 1 | 1 | pass | 18 | - |
| p3-investigate | green | 37c729a | a9f2e01 | 2 | 0 | - | - | 25 | - |
| p4-perf | green | 4bffa7b | c1b413e | 2 | 0 | - | - | 25 | - |
| p4-prototype | green | 267a750 | c23a6fa | 2 | 0 | - | - | 26 | - |
| p4-no-fit | red | 8c2f3a2 | b4c3b9c | 5 | 1 | 1 | pass | 26 | - |
| w1-plan | green | 8c7e324 | 157da6e | 1 | 0 | - | - | 31 | - |
| w1-tokens | red | 339c224 | 5ca9f64 | 2 | 2 | 1 | pass | 31 | - |
| w1-writer | green | 2879eca | 29cf25b | 5 | 0 | - | - | 30 | - |
| n1-chain | red | 528733d | 9da27ad | 5 | 2 | 5 | pass | 31 | - |
| n1-result | red | eb7555b | 22c68e3 | 4 | 2 | 5 | pass | 39 | - |
| n1-states | red | 79ebbbd | 0813b9a | 2 | 1 | 4 | pass | 46 | - |
| n1-run | red | cddc846 | 6384b70 | 5 | 1 | 4 | pass | 51 | - |
| n2-setup | red | 613f924 | bddec0c | 7 | 1 | 1 | pass | 50 | - |
| n2-tests | red | 6e07b42 | e83b66c | 3 | 1 | 1 | pass | 57 | - |
| n2-probe | red | a19906c | b02740c | 3 | 1 | 1 | pass | 66 | - |
| n2-blocks | red | c84f53d | 6d4e051 | 2 | 1 | 1 | pass | 73 | - |
| n2-gate | red | f0f908e | 37bc028 | 4 | 1 | 3 | pass | 70 | - |
| g3-records | green | 2eb7af9 | 4f47d50 | 2 | 0 | - | - | 60 | - |
| g3-status | red | 5995a95 | 93436fb | 3 | 1 | 1 | pass | 62 | - |
| g3-size | red | d49c1c2 | c6044ba | 2 | 1 | 1 | pass | 66 | - |
| g1-levels | red | 37aa8de | b87571a | 3 | 1 | 1 | pass | 69 | - |
| g2-examine | red | d766374 | 84ef26c | 4 | 1 | 1 | pass | 72 | - |
| readme-look | green | 423aad5 | b3b4634 | 2 | 0 | - | - | 75 | - |
| readme-entry | green | 58df520 | 593ec85 | 3 | 0 | - | - | 71 | - |
| trial-b-design | green | dc1c8cd | 135c817 | 5 | 0 | - | - | 69 | - |
| claude-confirmed | green | 1d4749e | 1a41b7c | 4 | 0 | - | - | 53 | - |

The first replay (8.1 minutes) also put the test files of each sprint back to the plan commit; it gave 57 green, 0 red and the same 2 that could not run.

## Why the reading changed

The first replay put back each file of the work, test files too. Then the tests that the sprint added go with the work, and the old tests cannot see new behaviour, so that number does not answer the question. The lead's review asked for this second reading: the tests of the time are the tests at "done", and only the other files go back. The counts at the top are from the second reading.

## What the numbers say

- Each sprint whose work adds or changes a test file that the project test command runs is red. Each sprint with no such test file is green.
- Two of the green ones added test files only under `bench/test/`, which `npm test` of that time does not run (`test:bench` runs them).
- The other green ones added no test file: for those, only the locked checks see the work.
