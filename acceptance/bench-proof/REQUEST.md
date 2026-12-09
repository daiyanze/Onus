Make the proof-report bench one command that the owner runs in a terminal, in place of a prompt that he pastes into a Claude Code session.

`node bench/proof.mjs --stage <smoke|pilot|full>` does all of this, in order:

1. Preflight. It checks that the Onus and onus-test checkouts are on `main`; that the json-server checkout is at commit 89a34a44b7a6a5311dc84f3b8a1b8b45c0905aea with its dependencies installed as `pnpm install --frozen-lockfile --ignore-scripts` gives them (when they are not, it prepares them itself under `~/.onus-bench/`); and that the clean Claude config folder answers `claude -p "Say OK" --output-format json` with `"is_error": false`. When the login is missing, it prints the one command the owner must run to log in, and exits with a non-zero code. It never handles a login, a key or a secret itself.
2. The self-test of the task set. It stops when that fails.
3. A dry-run summary: the count of trials, the tasks, the arms, the model, and an estimate of the time. Then it asks `continue? [y/N]` and starts no trial without `y`. `--yes` skips the question.
4. The run. The parameters of each stage are fixed data in the repository, not typed by hand: smoke is A02, A08, T3 × none, prompt, onus × 1 trial (9 trials) in `bench/results-smoke/`; pilot is A02, A04, A08, A10, T2, T3 × the same arms × 2 trials (36 trials), not mixed with the formal results; full is all tasks of suite proof-v1 × the same arms × 4 trials. All stages use `--strict --timeout-min 90 --grade-twice` and one model, which `--model` can change.
5. Resume. When the run stops part way, running the same command again does not run again a trial that already has a result of the same bench hash; it runs only the missing ones.
6. At the end it prints the result table (`report.mjs`) and, where the stage gives one, the verdict lines.

The paths of the onus-test and json-server checkouts come from options or environment variables, with defaults. `--dry-run` does steps 1 to 3 and starts no trial. The harness's tests (`npm run test:bench`) cover the new command with the fake runtime, and `bench/README.md` says how to run it.
