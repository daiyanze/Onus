# Evidence: bench-proof

**pass** · 13 of 13 checks pass · head 250b66d · plan 5d3c4e2 · lock 782c2f2d0407
2026-12-09T14:05:12.878Z · onus 0.22.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `d21f7cb95463e50b064350d8f025467df5e9104c`

Levels, stated by the author (no script sees if a check drives the real thing): 12 surface, 1 test, 0 structure.

Size: 397 lines added, 2 removed, 7 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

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

## Request

> Make the proof-report bench one command that the owner runs in a terminal, in place of a prompt that he pastes into a Claude Code session.
> 
> `node bench/proof.mjs --stage <smoke|pilot|full>` does all of this, in order:
> 
> 1. Preflight. It checks that the Onus and onus-test checkouts are on `main`; that the json-server checkout is at commit 89a34a44b7a6a5311dc84f3b8a1b8b45c0905aea with its dependencies installed as `pnpm install --frozen-lockfile --ignore-scripts` gives them (when they are not, it prepares them itself under `~/.onus-bench/`); and that the clean Claude config folder answers `claude -p "Say OK" --output-format json` with `"is_error": false`. When the login is missing, it prints the one command the owner must run to log in, and exits with a non-zero code. It never handles a login, a key or a secret itself.
> 2. The self-test of the task set. It stops when that fails.
> 3. A dry-run summary: the count of trials, the tasks, the arms, the model, and an estimate of the time. Then it asks `continue? [y/N]` and starts no trial without `y`. `--yes` skips the question.
> 4. The run. The parameters of each stage are fixed data in the repository, not typed by hand: smoke is A02, A08, T3 × none, prompt, onus × 1 trial (9 trials) in `bench/results-smoke/`; pilot is A02, A04, A08, A10, T2, T3 × the same arms × 2 trials (36 trials), not mixed with the formal results; full is all tasks of suite proof-v1 × the same arms × 4 trials. All stages use `--strict --timeout-min 90 --grade-twice` and one model, which `--model` can change.
> 5. Resume. When the run stops part way, running the same command again does not run again a trial that already has a result of the same bench hash; it runs only the missing ones.
> 6. At the end it prints the result table (`report.mjs`) and, where the stage gives one, the verdict lines.
> 
> The paths of the onus-test and json-server checkouts come from options or environment variables, with defaults. `--dry-run` does steps 1 to 3 and starts no trial. The harness's tests (`npm run test:bench`) cover the new command with the fake runtime, and `bench/README.md` says how to run it.

## Project tests: pass

`npm run test:bench`

## Passed

### 1-preflight-main.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: a checkout off main stops the command before the self-test and any trial (the Onus checkout: exit 1, "the Onus checkout (/tmp/bench-proof-n4ZeND/onus-off/Onus) is on the branch feature-x, not "; the onus-test checkout: exit 1, "the onus-test checkout (/tmp/bench-proof-n4ZeND/test-off/onus-test) is on the branch featu"); with both on main it reaches the self-test
```

### 10-resume.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: 9 trials with one model (claude-sonnet-5-5); after 3 results removed and 1 given another bench hash, the same command runs only those 4 (A02/none/1, A02/onus/1, A02/prompt/1, A08/none/1) and keeps the 5 others; a third run runs none
```

### 11-result-table.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: after the 9 smoke trials the command prints a table of 11 rows with a row for each arm on each of A02, A08, T3
```

### 12-paths.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: the two paths reach the run when given only by options (--onus-test and --json-server) and only by variables (ONUS_TEST and JSON_SERVER_REPO)
```

### 13-tests-and-readme.mjs: pass

Before, at the lock (1):
```
not met: no test file of bench/test/ starts bench/proof.mjs with the fake runtime
```
Now (0):
```
ok: proof.test.mjs (3 tests, 3 about the command) pass with the fake runtime; bench/README.md gives "node bench/proof.mjs --stage smoke     # A02, A08, T3 x none, prompt, onus x 1 t" and the stages smoke, pilot, full
```

### 2-json-server.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: a ready checkout at 89a34a44b7a6 is used as it is; a checkout at another commit and one with no dependencies are not: the command prepares its own (~/.onus-bench/json-server-89a34a44b7a6; ~/.onus-bench/json-server-89a34a44b7a6) at that commit with pnpm's node_modules and goes on to the self-test
```

### 3-login.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: the probe is claude -p "Say OK" --output-format json in the clean folder; with "is_error": false it goes on; with the login missing it exits 1, runs no self-test or trial, touches no login, and prints "CLAUDE_CONFIG_DIR=/tmp/bench-proof-G5CGAO/w/home/.onus-bench/claude-clean claude"
```

### 4-self-test.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: the self-test runs after the login probe, in the onus-test checkout, with JSON_SERVER_REPO the json-server checkout; when it fails (with --yes) the command exits 1 with no question and no trial
```

### 5-dry-run-summary.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: --stage smoke --dry-run (exit 0) prints 9 trials, A02 A08 T3, none prompt onus, the model fake-model-q7 and a time, and starts no trial even with y typed
```

### 6-confirm.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: continue? [y/N] is asked, and no trial starts on n: exit 1, an empty line: exit 1, no answer (stdin closed): exit 1; y starts 9 trials; --yes with stdin closed starts 9
```

### 7-smoke-run.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: --stage smoke --yes --model fake-model-s5 runs the 9 trials A02,A08,T3 x none,prompt,onus x 1 into bench/results-smoke/ only, each with --model fake-model-s5, the clean folder, --grade-twice and --timeout-min 90; a CLAUDE.md in the clean folder stops every trial (--strict)
```

### 8-pilot.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: --stage pilot: the summary gives 36 trials; the run is A02,A04,A08,A10,T2,T3 x none,prompt,onus x 2 = 36 trials, --grade-twice, --timeout-min 90, model fake-model-p3, results in bench/results-pilot, none in bench/results/
```

### 9-full.mjs: pass

Before, at the lock (1):
```
not met: bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`
```
Now (0):
```
ok: --stage full takes every task of the suite: summary 96 trials naming the 8 tasks; the run is 8 x 3 arms x 4 = 96 trials, --grade-twice, --timeout-min 90, one model
```
