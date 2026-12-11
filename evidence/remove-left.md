# Evidence: remove-left

**pass** · 2 of 2 checks pass · head f0c9b22 · plan c341856 · lock 02346e04aa8d
2026-12-11T13:43:06.222Z · onus 0.24.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `6de1298cc79ee2f88c3e5c5e46f241e4114b3b65`

Levels, stated by the author (no script sees if a check drives the real thing): 0 surface, 2 test, 0 structure.

Size: 20 lines added, 3 removed, 2 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: `acceptance/bench-order/3-remove-retries.mjs` fails for this cause on CI. (The checks use a removal that leaves the folder; they cannot make Node 24 lose the race each time. The PR gives the count of runs before and after.)

## Request

> `removeDir` of `bench/lib/remove.mjs` removes a folder that another process still writes into. On Node 24, `rmSync` with `force` can return with no error and leave the folder: the writer deleted one of its own files during the removal, and `rmSync` reads the missing file as "nothing to remove". The harness then leaves the workspace of the trial on the disk and says nothing; `acceptance/bench-order/3-remove-retries.mjs` fails for this cause on CI. When the removal returns and the folder is still there, `removeDir` tries again, as it does on ENOTEMPTY. When the folder is still there after the last try, `removeDir` throws an error with the code ENOTEMPTY that names the folder.

## Project tests: pass

`npm run test:bench`

## Passed

### 1-left-folder-retries.mjs: pass

Before, at the lock (1):
```
FAIL: removeDir resolved to 1 after 1 removal(s) and the folder is still there
```
Now (0):
```
PASS: a removal that returns and leaves the folder is tried again until the folder is gone
```

### 2-left-after-last-try.mjs: pass

Before, at the lock (1):
```
FAIL: removeDir resolved to 1 after 1 removal(s); the folder is still there and nothing was thrown
```
Now (0):
```
PASS: a folder that is still there after the last try is an ENOTEMPTY error that names it
```
