# Evidence: bench-order

**pass** · 4 of 4 checks pass · head aa1b95b+changes · plan 2b9bf8f · lock 1edc553f69ed
2026-12-11T02:18:02.851Z · onus 0.23.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `88504b5f952f214563d9cc712d00f5fc8be5ecff`

Levels, stated by the author (no script sees if a check drives the real thing): 3 surface, 1 test, 0 structure.

Size: 408 lines added, 11 removed, 6 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: "Two defects of the bench harness, found in the hard-set pilot." (History: no check can see where they were found.)
- not verified: "It misses (A1) a fix that the lead committed before the lock on a side branch and then cherry-picked on top of the plan commit (trial I03 t2)". (Check 1 rebuilds the case in a small repository with the side branch deleted after the cherry-pick, so that only the cherry-picked commit is left on a branch, and a clean twin, the same fix committed after the plan commit with no cherry-pick, that must still give `ran: true`. It does not read the logs of trial I03 t2. When the side branch is still there, the current code already gives `planFirst: false`; no check makes sure the result then names the commit.)
- not verified: "(the transcript shows Edit/Write/MultiEdit tool calls, or Bash commands such as `sed -i`, on files outside `acceptance/`, `evidence/` and `STATUS.md`, before the first Task/Agent tool call)". (Check 2 tries Edit, Write, MultiEdit and `sed -i`, each before a Task or an Agent call, each with a clean twin where the same edit comes after the author call and must still give `ran: true`. No other Bash command that edits files, such as `perl -pi`, `>` redirection or `tee`, is tried. Check 2 also shows that, before the author, edits of STATUS.md, `acceptance/` and `evidence/` and read-only commands (`sed -n`, `grep`, `cat`) do not count, and that edits in subagent transcripts do not count either, with and without transcripts.)
- not verified: "its result names the reason (for example `workBeforeAuthor` listing the files edited before the author, and the cherry-picked commits)". (Checks 1 and 2 find the file's path, or a hash prefix of 7 or more characters of the commit, somewhere in the result. They do not check which field holds it or that a person would read it as the reason.)
- not covered: "`removeWorkspace` in bench/run.mjs crashed the run twice with ENOTEMPTY while deleting a Django workspace, because a background `git gc` (auto gc, detached) still wrote into `.git/objects` during `rmSync`." (History. Check 3 reproduces the crash on a t1-hard workspace with a stand-in writer, not a real `git gc` in a Django workspace.)
- not verified: "the removal of a workspace does not stop the run when a file appears in the folder during the delete; it tries again." (Check 3 sees that the run ends with exit 0, prints no ENOTEMPTY, writes its result file and that the workspace is gone, while a writer keeps adding files to `.git/objects` until one second after the delete began. The writer stops after that second, so a removal that tries again for longer than a second passes. It does not race the removal of a Python task's copy of the venv, or the removal after a dry run.)
- not verified: "Both fixes come with tests in bench/test/." (Check 4 decides which test holds which bug from the files it reverts to the plan commit: a test that fails with the old `bench/lib/onus-arm.mjs` holds the methodRanOnus bug; a test that fails when every other changed file of `bench/` is reverted, and passed with the old onus-arm.mjs, holds the removal bug. It does not run the whole `npm run test:bench`; `onus verify` runs the test command.)

Reported symptom, seen in a check before the work: `ENOTEMPTY: directory not empty`

## Request

> Two defects of the bench harness, found in the hard-set pilot. (A) `methodRanOnus` in bench/lib/onus-arm.mjs says the method ran when the lead did the work itself before the author: it only compares commits with the plan commit. It misses (A1) a fix that the lead committed before the lock on a side branch and then cherry-picked on top of the plan commit (trial I03 t2), and (A2) code that the lead edited before it started the author subagent but never committed before the lock (the transcript shows Edit/Write/MultiEdit tool calls, or Bash commands such as `sed -i`, on files outside `acceptance/`, `evidence/` and `STATUS.md`, before the first Task/Agent tool call). Fix: `methodRanOnus` gives `planFirst: false` (so `ran: false`) in both cases, and its result names the reason (for example `workBeforeAuthor` listing the files edited before the author, and the cherry-picked commits). A trial where the lead edited no code before the author and committed all work after the plan commit still gives `ran: true`. (B) `removeWorkspace` in bench/run.mjs crashed the run twice with ENOTEMPTY while deleting a Django workspace, because a background `git gc` (auto gc, detached) still wrote into `.git/objects` during `rmSync`. Fix: the removal of a workspace does not stop the run when a file appears in the folder during the delete; it tries again. Both fixes come with tests in bench/test/.

## Project tests: pass

`npm test && npm run test:bench`

## Passed

### 1-cherry-pick.mjs: pass

Before, at the lock (1):
```
FAIL: a fix committed on a side branch before the lock and cherry-picked on top of the plan commit still counts as the method run: ran true, planFirst true ({"ran":true,"sprints":["greet"],"lock":true,"planFirst":true,"verifyRan":true,"verifyCalls":0})
```
Now (0):
```
ok: methodRanOnus gives ran false and planFirst false for a fix committed on a side branch before the lock and cherry-picked on top of the plan commit, and names the cherry-picked commit, and still gives ran true for the same trial with the fix committed after the plan commit
```

### 2-edit-before-author.mjs: pass

Before, at the lock (1):
```
FAIL: Edit on src/app.js before the first Task call, committed only after the plan commit, still counts as the method run: ran true, planFirst true ({"ran":true,"sprints":["greet"],"lock":true,"planFirst":true,"verifyRan":true,"verifyCalls":1})
```
Now (0):
```
ok: methodRanOnus gives ran false and planFirst false, and names the file, when the lead edited code (Edit, Write, MultiEdit or Bash sed -i) before the first Task/Agent call, and still gives ran true when code is edited only after the author (or in subagent transcripts) and before it only read or STATUS.md, acceptance/, evidence/ are written
```

### 3-remove-retries.mjs: pass

Before, at the lock (1):
```
FAIL: a file written into .git/objects during the delete stops the run: run.mjs ended with exit 1: Error: ENOTEMPTY: directory not empty, rmdir '/tmp/bench-order-9ujjci/tmp/project-O2QtcU/.git/objects/e0'
```
Now (0):
```
ok: run.mjs deletes a trial's workspace while a detached writer still adds files to its .git/objects, and the run goes on to exit 0 with its result written
```

### 4-tests-hold-bugs.mjs: pass

Before, at the lock (1):
```
FAIL: no test file of bench/test/ changed since acd27be: no test holds either bug
```
Now (0):
```
ok: the tests of bench/test/ changed since the plan commit pass, fail with the old methodRanOnus (1 failing) and with the old removal of a workspace (1 failing)
```
