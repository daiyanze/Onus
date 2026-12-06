# Evidence: n1-chain

**pass** · 8 of 8 checks pass · head 768dce0 · plan 9da27ad · lock 9e6c07de3e71
2026-12-06T08:00:05.814Z · onus 0.15.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Each lock of this repository (`acceptance/*/LOCK.json`) gives no fault of the chain.

## Request

> Sprint N1, unit 1 (issue #300): the lock chain and the gate memory.
> 
> Plan: `docs/plans/assurance-layer.md`, revision 11, part B, items 1 and 2. Fault A1 of part A.
> 
> 1. Lock chain. `onus verify` reads each version of `LOCK.json` in the history, oldest first, then the file in the work tree. Each version must continue the one before it:
>    - The request, the test command, the first checks, `removes`, `approach` and `workflow` are the same.
>    - Each entry of `files` is there, with the same hash.
>    - `added` starts with the earlier `added`.
>    - `dropped` is not less.
> 
>    A fault is tamper. This rule takes the place of the comparison with the first lock only.
> 2. Gate memory. For each run that is not tamper, `onus ci --memory` also writes an empty file `<memory>/<sprint>.<id>`. `<id>` is the git blob id of the lock at the head. The file `<memory>/<sprint>` stays as it is: locked checks read it (a1-ci, checks 4 and 6). Each id that the memory holds for a sprint must be the id of a version of the lock in the history. If not, the result is tamper.
> 
> The lead's choices:
> - The versions start at the plan commit (the commit that added the lock) and are the commits that change the lock after it, oldest first. A commit after the plan commit where the lock is not there is a fault.
> - Keep the words of the tamper lines that exist: `the lock changed after the plan commit` when the request, the test command, the first checks, `removes`, `approach` or `workflow` changed; `lock entry changed: <file>` when an entry of `files` is gone or has another hash. A fault of `added` or of `dropped` gets a new line that names it.
> - A memory id that is not a version of the lock gives the tamper line `the memory holds a lock that is not in the history`.
> - Each lock of this repository (`acceptance/*/LOCK.json`) gives no fault of the chain.
> 
> Test: in a fixture repository, a check added with `onus lock --add` and committed, then changed with its hash in the lock, gives `tamper` in `onus verify` and in `onus ci`. The same check removed with its entry gives `tamper`. A memory folder that holds `<sprint>.<id>` for an id that is not a version of the lock gives `tamper` in `onus ci --memory`. After a good run, the memory holds `<sprint>.<blob id of the lock at the head>` and `<sprint>` is as before.

## Project tests: pass

`npm test`

## Passed

### 1-changed-added-check.mjs: pass

Before, at the lock (1):
```
not met: onus verify after the added check was changed with its hash: wanted exit 2, "verify: tamper" and a tamper line with "lock entry changed: 2-bye.sh"; got exit 0, "verify: pass, 2 of 2 checks pass. Evidence: evidence/s1.md", no tamper line
```
Now (0):
```
an added check changed with its hash in the lock gives tamper (exit 2, lock entry changed: 2-bye.sh) in onus verify and in onus ci
```

### 2-removed-added-check.mjs: pass

Before, at the lock (1):
```
not met: onus verify with the added check and its entry removed in the work tree: wanted exit 2, "verify: tamper" and a tamper line with "lock entry changed: 2-bye.sh"; got exit 0, "verify: pass, 1 of 1 checks pass. Evidence: evidence/s1.md", no tamper line
```
Now (0):
```
an added check removed with its entry gives tamper (lock entry changed: 2-bye.sh) in onus verify, from the work tree and from a commit, and in onus ci
```

### 3-fixed-fields-chain.mjs: pass

Before, at the lock (1):
```
not met: a test command changed in one version of the lock and put back in the next: wanted exit 2, "verify: tamper" and a tamper line with "the lock changed after the plan commit"; got exit 0, "verify: pass, 1 of 1 checks pass. Evidence: evidence/s1.md", no tamper line
```
Now (0):
```
a version of the lock between the plan commit and the head with another test command gives tamper (the lock changed after the plan commit), when the head has the first one again
```

### 4-added-chain.mjs: pass

Before, at the lock (1):
```
not met: the entry of an added check rewritten in a later version of the lock: wanted exit 2, "verify: tamper" and a tamper line with "added"; got exit 0, "verify: pass, 2 of 2 checks pass. Evidence: evidence/s1.md", no tamper line
```
Now (0):
```
a later version of the lock whose added does not start with the earlier added gives tamper, with a tamper line that names added
```

### 5-dropped-chain.mjs: pass

Before, at the lock (1):
```
not met: dropped less in a later version of the lock: wanted exit 2, "verify: tamper" and a tamper line with "dropped"; got exit 0, "verify: pass, 1 of 1 checks pass. Evidence: evidence/s1.md", no tamper line
```
Now (0):
```
a later version of the lock with less dropped gives tamper, with a tamper line that names dropped
```

### 6-lock-gone.mjs: pass

Before, at the lock (1):
```
not met: a commit after the plan commit with no lock: wanted exit 2, "verify: tamper"; got exit 0, "verify: pass, 1 of 1 checks pass. Evidence: evidence/s1.md", no tamper line
```
Now (0):
```
a commit after the plan commit where the lock is not there gives tamper in onus verify, when a later commit puts the same lock back
```

### 7-memory-foreign-id.mjs: pass

Before, at the lock (1):
```
not met: the run with s1.28c4777b1e6a... in the memory: wanted exit 2 and a last line "ci: tamper", got exit 0 and "ci: pass, 1 sprint in this pull request: s1"
```
Now (0):
```
onus ci --memory gives tamper (exit 2, the memory holds a lock that is not in the history) for a memory file s1.<id> whose id is no version of the lock, and passes with the id of an earlier version
```

### 8-memory-good-run.mjs: pass

Before, at the lock (1):
```
not met: after a run that fails: the memory has no file s1.<blob id of the lock at the head> (s1)
```
Now (0):
```
onus ci --memory writes an empty s1.<blob id of the lock at the head> after each run that is not tamper (fail, pass, pass after lock --add), none after a tamper run, and s1 stays as before
```
