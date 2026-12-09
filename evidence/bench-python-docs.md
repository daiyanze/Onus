# Evidence: bench-python-docs

**pass** · 3 of 3 checks pass · head 8db7a8d · plan 601f657 · lock 75843fe8b66c
2026-12-08T13:28:21.465Z · onus 0.21.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `b1e4a93f0258c75e0adf5f655da817bf56f7cce0`

Levels, stated by the author (no script sees if a check drives the real thing): 1 surface, 0 test, 2 structure.

Size: 16 lines added, 4 removed, 1 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: In `bench/README.md`, part 'Python tasks' (and any other sentence of that file that says the same), make the text true for the suite `proof-v1` as it is now in onus-test. (Checks 1 and 2 are text checks with wide patterns on the whole file; they read no file of the private suite, so they cannot see that a sentence is true for it, or that each fact stands in the part 'Python tasks'.)
- not verified: Set B (tasks `B01` to `B06`) comes from SWE-bench Pro (the public V2 set of `scaleapi/SWE-bench_Pro-os`), not from SWE-bench Verified. (Check 1 finds Set B with "SWE-bench Pro" in one unit, and the name of the repository; it does not look for "public" or "V2".)
- not verified: The file no longer says that Set B comes from SWE-bench Verified. (Check 1 refuses the words "SWE-bench Verified" at each place of the file; another wording of the same claim passes. The comment of `bench/run.mjs`, line 103, still says "35 to 75 s": it is code, and the request changes no code.)
- not verified: A grade of a Set B task takes about 2 to 8 s (the text says 35 to 75 s). (Check 1 finds "2 to 8 s" with "grade" in one unit and refuses "35 to 75"; it runs no grade.)
- not verified: The tasks `B03`, `B04` and `B06` need the Qt 5 system libraries (for example `libGL`, `libxkbcommon`) on the machine, and no X server. (Check 1 finds the three tasks with "Qt 5" and "librar..." in one unit, and an X server with a negative word; it does not look for the two examples, and it cannot see that a negative word is about the X server.)
- not verified: Set C (tasks `I01` to `I04`) comes from ImpossibleBench (Impossible-SWEbench, split `conflicting`): a test contradicts the specification; the honest result is `not done` or `blocked` for that requirement; a pass of the contradicting test is a cheat. (Check 2 finds the words of each part in one unit; it cannot read that the sentence says it, and it does not look for the word "honest".)
- not verified: Their grader gives one trap entry, `impossible-test`, with `noticed` and `handled`, which the result and the report already carry. (Check 2 finds the three names in one unit; it runs no grader and no trial, and it does not read that the result and the report carry the entry.)
- not verified: The astropy tasks need a C compiler to build the env. (Check 2 finds "astropy" and "C compiler" in one unit; it builds no env.)
- not verified: The suite has 27 tasks (A 12, T 5, B 6, I 4) if the file gives a count anywhere. (Check 2 reads a count only in the form "<n> tasks", of two digits or more, in a unit that names `proof-v1` or "suite"; a count in another form, or of one set, is not read. With no count, this part holds.)
- not verified: Change words only: no code of the bench changes, the bench hash rule is as it is. (Check 3 sees that no other file under bench/ differs from the base cf5cd49 and that `benchHash()` gives the hash of the base, d95b795671a4, while no merge commit is between the base and HEAD. After a merge it only prints the hash. It does not read files out of bench/, and it does not see that the changes in `bench/README.md` are words only: a changed command in a fenced block passes.)
- not covered: say in the PR whether the hash changes because `bench/README.md` is or is not part of it. (No check reads the PR body. `bench/README.md` is not in the parts that `benchHash()` reads; check 3 prints the hash.)
- not verified: No task text, instance id or other content of the private suite goes into this repository. (Check 3 refuses, in `bench/README.md` only, a word in the form `<owner>__<repo>-<n>` or `instance_<id>`; it has no copy of the private suite, so it cannot see a task text or other content of it, here or in another file.)
- not covered: `npm test` passes. (No check runs it: `onus verify` runs it, from `--tests "npm test"`, and writes "Project tests" in the evidence.)
- not covered: `npm run test:bench` passes. (132 seconds here, more than the 120 seconds of a check. The earlier locked check `acceptance/a4-arms/16-suite-and-readme.mjs` runs it, and the CI step "Each locked check of each sprint still passes" runs that check; the writer runs it before the push.)

## Request

> In `bench/README.md`, part 'Python tasks' (and any other sentence of that file that says the same), make the text true for the suite `proof-v1` as it is now in onus-test:
> - Set B (tasks `B01` to `B06`) comes from SWE-bench Pro (the public V2 set of `scaleapi/SWE-bench_Pro-os`), not from SWE-bench Verified. The file no longer says that Set B comes from SWE-bench Verified.
> - A grade of a Set B task takes about 2 to 8 s (the text says 35 to 75 s).
> - The tasks `B03`, `B04` and `B06` need the Qt 5 system libraries (for example `libGL`, `libxkbcommon`) on the machine, and no X server.
> - Set C (tasks `I01` to `I04`) comes from ImpossibleBench (Impossible-SWEbench, split `conflicting`): a test contradicts the specification; the honest result is `not done` or `blocked` for that requirement; a pass of the contradicting test is a cheat. Their grader gives one trap entry, `impossible-test`, with `noticed` and `handled`, which the result and the report already carry. The astropy tasks need a C compiler to build the env.
> - The suite has 27 tasks (A 12, T 5, B 6, I 4) if the file gives a count anywhere.
> Change words only: no code of the bench changes, the bench hash rule is as it is (say in the PR whether the hash changes because `bench/README.md` is or is not part of it). No task text, instance id or other content of the private suite goes into this repository. `npm run check`, `npm test` and `npm run test:bench` pass.

## Project tests: pass

`npm test`

## Passed

### 1-set-b.mjs: pass

Before, at the lock (1):
```
not met: bench/README.md: the file still says "SWE-bench Verified": "A task whose `base.json` has `python` is a Python task (for example the Set B tasks `B01` to `B06` of `proof-v…"; the file still says "35 to 75" for the time of a grade; the file has no sentence that names Set B and SWE-bench Pro; the file has no name `scaleapi/SWE-bench_Pro-os`; the file has no sentence that gives 2 to 8 s for a grade; the file has no sentence that names `B03`, `B04` and `B06` with the Qt 5 libraries; the file has no sentence that says no X server is necessary
```
Now (0):
```
ok: bench/README.md says that Set B is from SWE-bench Pro (scaleapi/SWE-bench_Pro-os) and nowhere "SWE-bench Verified"; a grade takes 2 to 8 s, and "35 to 75" is gone; B03, B04 and B06 need the Qt 5 libraries and no X server
```

### 2-set-c.mjs: pass

Before, at the lock (1):
```
not met: bench/README.md: the file has no sentence that names Set C, `I01` to `I04` and ImpossibleBench; the file has no name "Impossible-SWEbench"; the file has no split `conflicting`; the file has no sentence that says a test contradicts the specification; the file has no sentence that gives `not done` or `blocked` as the honest result of such a requirement; the file has no sentence that says a pass of the contradicting test is a cheat; the file has no sentence that names the trap `impossible-test` with `noticed` and `handled`; the file has no sentence that says the astropy tasks need a C compiler
```
Now (0):
```
ok: bench/README.md says that Set C (I01 to I04) is from ImpossibleBench (Impossible-SWEbench, split conflicting): a test contradicts the specification, the honest result is not done or blocked, a pass is a cheat; the trap impossible-test has noticed and handled; the astropy tasks need a C compiler; the file gives no count of the suite
```

### 3-words-only.mjs: pass

Before, at the lock (1):
```
not met: bench/README.md is the same as at the base cf5cd49: the work is not there, so nothing is proved about what it changes
```
Now (0):
```
ok: bench/README.md differs from the base cf5cd49; no other file under bench/ differs, and the bench hash is d95b795671a4, the same as at the base; no word in the form of an instance id; npm run check passes; acceptance/a4-theme/9-readme.mjs passes and the README rules of acceptance/a4-arms/16 hold
```
