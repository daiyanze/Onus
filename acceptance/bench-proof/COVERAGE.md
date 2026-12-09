# Coverage of bench-proof

The surface checks run `node bench/proof.mjs` in a copy of the working tree
committed on `main`, with a fake onus-test checkout (an invented suite
proof-v1 of 8 tasks), a fake json-server checkout (one local package,
installed by the real pnpm), a `git` stand-in that shows its commit as
89a34a44b7a6a5311dc84f3b8a1b8b45c0905aea, and a fake `claude` on PATH. No
real Claude Code, onus-test, json-server or network.

- not verified: Make the proof-report bench one command that the owner runs in a terminal, in place of a prompt that he pastes into a Claude Code session. (Checks 1 to 12 run the command. No check reads the old prompts or sees a real terminal: the answer `y` comes on a pipe, not from a TTY.)
- not verified: 1. Preflight. It checks that the Onus and onus-test checkouts are on `main`; that the json-server checkout is at commit 89a34a44b7a6a5311dc84f3b8a1b8b45c0905aea with its dependencies installed as `pnpm install --frozen-lockfile --ignore-scripts` gives them (when they are not, it prepares them itself under `~/.onus-bench/`); and that the clean Claude config folder answers `claude -p "Say OK" --output-format json` with `"is_error": false`. (Checks 1 to 3. The commit id is shown by a `git` stand-in, the clone comes from a local origin through git's insteadOf, and the package set is one local package: not the real json-server and its lockfile. A checkout with the wrong packages installed, but some installed, is not tried.)
- not verified: It never handles a login, a key or a secret itself. (Check 3 sees no other call of `claude`, no change in the config folder and no token printed, with the login missing. It cannot see what the code would do in other states, or read the environment of the process.)
- not verified: 2. The self-test of the task set. (Check 4 runs a fake self-test at `hidden/proof-v1/test/suite.test.mjs`: not the real tests of onus-test, and not the Set B environments.)
- not verified: 4. The run. The parameters of each stage are fixed data in the repository, not typed by hand: (Checks 7 to 9 see that the stage name alone gives the right trials. No check finds where the data is kept.)
- not verified: full is all tasks of suite proof-v1 × the same arms × 4 trials. (Check 9 uses a fake suite of 8 tasks and expects the stage to take them all from the suite; a fixed list of the 27 real task IDs would fail it.)
- not verified: All stages use `--strict --timeout-min 90 --grade-twice` and one model, which `--model` can change. (`--timeout-min 90` and `--grade-twice` are read from the results of each stage; `--strict` is seen only on smoke, by a CLAUDE.md in the clean folder that stops every trial.)
- not verified: 5. Resume. When the run stops part way, running the same command again does not run again a trial that already has a result of the same bench hash; it runs only the missing ones. (Check 10 makes the stop by removing result files and changing one bench hash, not by stopping a process during a trial.)
- not covered: 6. At the end it prints the result table (`report.mjs`) and, where the stage gives one, the verdict lines. (Check 11 sees the table after smoke. No check sees verdict lines: the request does not say which stage gives them, or what they say.)
- not covered: The paths of the onus-test and json-server checkouts come from options or environment variables, with defaults. (Check 12 sees options and variables; no check sees the defaults, which the request does not name.)
- not verified: The harness's tests (`npm run test:bench`) cover the new command with the fake runtime, and `bench/README.md` says how to run it. (Check 13 runs only the test files that start `bench/proof.mjs`, sees that a name of a test is about the command and that the file names the fake runtime, and reads a command line and the three stage names in the README. It does not judge what the tests cover or whether the README text is clear; the whole `npm run test:bench` is not run.)
