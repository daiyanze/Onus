GitHub issue daiyanze/Onus#249: onus.mjs does nothing and exits 0 when its path has a symbolic link (macOS $TMPDIR)

## Problem

`scripts/onus.mjs` runs `main` only when this test is true (line 354):

```js
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
```

Node gives `import.meta.url` as the real path of the script. `process.argv[1]` is the path as typed. When the path contains a symbolic link, the two are different. Then the script does nothing and exits with code 0.

On macOS, `$TMPDIR` is `/var/folders/...`, and `/var` is a link to `/private/var`. So every copy of `onus.mjs` under the temporary directory does nothing.

## Reproduce (macOS)

```sh
D=$(mktemp -d)
cp scripts/onus.mjs scripts/onus-more.mjs "$D/"
node "$D/onus.mjs" --version; echo "exit=$?"                 # no output, exit=0
node "$(cd "$D" && pwd -P)/onus.mjs" --version; echo "exit=$?" # usage, exit=1
```

## Effects

1. `npm run test:bench` on macOS: 23 of 92 tests fail at `afebdec`. The bench runs `onus lock` from the method copy in `$TMPDIR`. Lock writes no `LOCK.json`, so the plan commit stops with "nothing to commit, working tree clean". With `TMPDIR` set to the real path (`export TMPDIR="$(cd "$TMPDIR" && pwd -P)/"`), 92 of 92 pass.
2. Inferred, not tested end to end: when a project reaches `onus.mjs` through a link (a linked checkout or a linked `scripts/`), `onus verify --hook` also exits 0 with no check. The Stop hook then lets the agent stop. This removes the gate with no message.

CI runs on Linux with no link in the path, so CI does not show it.

## Expected

The script runs `main` when Node runs it directly, through a link or not. When it does not run `main`, it does not exit 0 silently.

## Possible fix

Compare real paths, for example `realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)`. Add a test that runs the script through a symbolic link. Do the same check for any other script with this guard.

Found during the bench pilot (#169), on macOS, Node v26.7.0. The pilot is paused until this is fixed or the work-around is accepted.

## Comment on the issue

The same guard is in `bench/themes/t1-hard/seed/ledger.mjs`. The bench puts the trial project in `$TMPDIR` (`project-*`). On macOS, when the agent under test runs `node /var/folders/.../ledger.mjs` by its full path, the CLI does nothing and exits 0. That can change what the agent sees and so the score. A run from the project directory with a relative path (`node ledger.mjs`) is not affected, because `argv[1]` then resolves from the real cwd. Decide if the seed keeps this guard (it is part of the task) or if the bench must give the trial a real path.
