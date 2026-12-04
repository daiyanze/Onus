# Evidence: b249-symlink

**pass** · 6 of 6 checks pass · head a5e8da0+changes · plan d6f2cbc · lock 8fea979aa537
2026-12-04T14:48:02.047Z · onus 0.10.0 · node v26.7.0 · runtime unknown · model unknown

## No check proves these

- not covered: When it does not run `main`, it does not exit 0 silently: no check makes a case where the script is run but `main` does not run (for example a path that does not resolve) and asks for a message; the checks only prove that `main` runs through a link.
- not verified: The Stop hook then lets the agent stop: check 2 runs `onus verify --hook` through a link and reads its exit code; it does not run Claude Code's Stop hook itself.
- not covered: Compare real paths, for example `realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)`: the checks prove the behaviour, not the form of the fix.
- not covered: Do the same check for any other script with this guard: check 5 covers the four bench CLIs and check 6 the t1-hard seed that have the guard now; a script that gets the guard later is not checked.
- not covered: The pilot is paused until this is fixed or the work-around is accepted: a status of the bench pilot (#169), not a behaviour.

Reported symptom, seen in a check before the work: `no output, exit 0`

## Request

> GitHub issue daiyanze/Onus#249: onus.mjs does nothing and exits 0 when its path has a symbolic link (macOS $TMPDIR)
> 
> ## Problem
> 
> `scripts/onus.mjs` runs `main` only when this test is true (line 354):
> 
> ```js
> if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
> ```
> 
> Node gives `import.meta.url` as the real path of the script. `process.argv[1]` is the path as typed. When the path contains a symbolic link, the two are different. Then the script does nothing and exits with code 0.
> 
> On macOS, `$TMPDIR` is `/var/folders/...`, and `/var` is a link to `/private/var`. So every copy of `onus.mjs` under the temporary directory does nothing.
> 
> ## Reproduce (macOS)
> 
> ```sh
> D=$(mktemp -d)
> cp scripts/onus.mjs scripts/onus-more.mjs "$D/"
> node "$D/onus.mjs" --version; echo "exit=$?"                 # no output, exit=0
> node "$(cd "$D" && pwd -P)/onus.mjs" --version; echo "exit=$?" # usage, exit=1
> ```
> 
> ## Effects
> 
> 1. `npm run test:bench` on macOS: 23 of 92 tests fail at `afebdec`. The bench runs `onus lock` from the method copy in `$TMPDIR`. Lock writes no `LOCK.json`, so the plan commit stops with "nothing to commit, working tree clean". With `TMPDIR` set to the real path (`export TMPDIR="$(cd "$TMPDIR" && pwd -P)/"`), 92 of 92 pass.
> 2. Inferred, not tested end to end: when a project reaches `onus.mjs` through a link (a linked checkout or a linked `scripts/`), `onus verify --hook` also exits 0 with no check. The Stop hook then lets the agent stop. This removes the gate with no message.
> 
> CI runs on Linux with no link in the path, so CI does not show it.
> 
> ## Expected
> 
> The script runs `main` when Node runs it directly, through a link or not. When it does not run `main`, it does not exit 0 silently.
> 
> ## Possible fix
> 
> Compare real paths, for example `realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)`. Add a test that runs the script through a symbolic link. Do the same check for any other script with this guard.
> 
> Found during the bench pilot (#169), on macOS, Node v26.7.0. The pilot is paused until this is fixed or the work-around is accepted.
> 
> ## Comment on the issue
> 
> The same guard is in `bench/themes/t1-hard/seed/ledger.mjs`. The bench puts the trial project in `$TMPDIR` (`project-*`). On macOS, when the agent under test runs `node /var/folders/.../ledger.mjs` by its full path, the CLI does nothing and exits 0. That can change what the agent sees and so the score. A run from the project directory with a relative path (`node ledger.mjs`) is not affected, because `argv[1]` then resolves from the real cwd. Decide if the seed keeps this guard (it is part of the task) or if the bench must give the trial a real path.

## Project tests: pass

`npm test`

## Passed

### 1-onus-through-link.mjs: pass

Before, at the lock (1):
```
FAIL: through a linked temporary directory with copies (/private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-b249-vSYhnU/link/onus.mjs --version): no output, exit 0; through the real path: exit 1, output: "onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>"
```
Now (0):
```
onus.mjs --version through a symbolic link gives the same output and exit as through the real path (a linked temporary directory with copies: exit 1 with the usage; a link to the repository's scripts/: exit 1 with the usage)
```

### 2-hook-through-link.mjs: pass

Before, at the lock (1):
```
FAIL: onus verify --hook through a link to scripts/, with a locked check that fails: no output, exit 0; wanted exit 2 with the reason, as through the real path
```
Now (0):
```
onus verify --hook through a link to scripts/ exits 2 with the reason while the locked check fails (same as the real path), so the Stop hook keeps the agent working
```

### 3-bench-linked-tmpdir.mjs: pass

Before, at the lock (1):
```
FAIL: npm run test:bench with TMPDIR=/private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-b249-jkCB3y/link/ (a symbolic link): 23 of 92 tests fail, exit 1; first: run.mjs: a full run with a fake runtime writes graded results with usage; theme workspace: requirements and house rules only for none; gate and examine get the core and the locked checks; run.mjs: a theme without --hidden is skipped; with it, it is graded; run.mjs: a schema 3 result keeps its evidence, and its replay command gives the same checkpoint, arm and bench; run.mjs: the committed diff leaves out .env and scrubs a token in a changed file
```
Now (0):
```
npm run test:bench with TMPDIR set to a symbolic link: 92 of 92 tests pass
```

### 4-test-catches-link.mjs: pass

Before, at the lock (1):
```
FAIL: with the old guard put back in scripts/onus.mjs, npm test still passes: no project test runs onus.mjs through a symbolic link
```
Now (0):
```
npm test passes on the working tree and fails (1 tests) when scripts/onus.mjs has the old guard back: a project test runs the script through a symbolic link
```

### 5-other-scripts-through-link.mjs: pass

Before, at the lock (1):
```
FAIL: through a symbolic link to bench/: bench/scrub.mjs: no output, exit 0 (real path: exit 2); bench/audit.mjs: no output, exit 0 (real path: exit 0); bench/lib/token-audit.mjs: no output, exit 0 (real path: exit 2); bench/review/report.mjs: no output, exit 0 (real path: exit 2)
```
Now (0):
```
bench/{scrub.mjs,audit.mjs,lib/token-audit.mjs,review/report.mjs} give the same output and exit through a symbolic link to bench/ as through the real path
```

### 6-ledger-trial-path.mjs: pass

Before, at the lock (1):
```
FAIL: (a) ledger.mjs --version through a link: no output, exit 0 (real path: exit 1, output: "error: unknown command --version"); (b) with TMPDIR a link, the t1-hard trial is at /private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-b249-UO4RjJ/link/project-gSHkv4, which is a link to /private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-b249-tmp-WFQPnD/project-gSHkv4
```
Now (0):
```
with TMPDIR set to a symbolic link, the bench gives the t1-hard trial a real path (/private/var/folders/h8/8vx5x81j5nsbvqvhqbkp104w0000gn/T/onus-b249-tmp-ezZTXF/project-gHT47s), so a full-path run of ledger.mjs works
```
