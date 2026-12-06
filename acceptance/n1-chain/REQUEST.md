Sprint N1, unit 1 (issue #300): the lock chain and the gate memory.

Plan: `docs/plans/assurance-layer.md`, revision 11, part B, items 1 and 2. Fault A1 of part A.

1. Lock chain. `onus verify` reads each version of `LOCK.json` in the history, oldest first, then the file in the work tree. Each version must continue the one before it:
   - The request, the test command, the first checks, `removes`, `approach` and `workflow` are the same.
   - Each entry of `files` is there, with the same hash.
   - `added` starts with the earlier `added`.
   - `dropped` is not less.

   A fault is tamper. This rule takes the place of the comparison with the first lock only.
2. Gate memory. For each run that is not tamper, `onus ci --memory` also writes an empty file `<memory>/<sprint>.<id>`. `<id>` is the git blob id of the lock at the head. The file `<memory>/<sprint>` stays as it is: locked checks read it (a1-ci, checks 4 and 6). Each id that the memory holds for a sprint must be the id of a version of the lock in the history. If not, the result is tamper.

The lead's choices:
- The versions start at the plan commit (the commit that added the lock) and are the commits that change the lock after it, oldest first. A commit after the plan commit where the lock is not there is a fault.
- Keep the words of the tamper lines that exist: `the lock changed after the plan commit` when the request, the test command, the first checks, `removes`, `approach` or `workflow` changed; `lock entry changed: <file>` when an entry of `files` is gone or has another hash. A fault of `added` or of `dropped` gets a new line that names it.
- A memory id that is not a version of the lock gives the tamper line `the memory holds a lock that is not in the history`.
- Each lock of this repository (`acceptance/*/LOCK.json`) gives no fault of the chain.

Test: in a fixture repository, a check added with `onus lock --add` and committed, then changed with its hash in the lock, gives `tamper` in `onus verify` and in `onus ci`. The same check removed with its entry gives `tamper`. A memory folder that holds `<sprint>.<id>` for an id that is not a version of the lock gives `tamper` in `onus ci --memory`. After a good run, the memory holds `<sprint>.<blob id of the lock at the head>` and `<sprint>` is as before.
