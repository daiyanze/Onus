# Evidence: n1-states

**pass** · 9 of 9 checks pass · head 2ebe804 · plan 0813b9a · lock 0b878ade7286
2026-12-06T09:10:51.252Z · onus 0.15.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Sprint N1, unit 3 (issue #302): the work states.
- not covered: Plan: `docs/plans/assurance-layer.md`, revision 11, part B, item 5. Fault A4 of part A.
- not covered: The number 5 does not change.

## Request

> Sprint N1, unit 3 (issue #302): the work states.
> 
> Plan: `docs/plans/assurance-layer.md`, revision 11, part B, item 5. Fault A4 of part A.
> 
> 5. Work states. `onus verify` gives each run a state: the id of the git tree of the work tree as it is, with no `evidence/`. It writes a log line only when the state or the failing set is not that of the last line of the sprint. A run on the state of the last line gives the result and the note of that line. "No progress" is then 5 states in a row with the same failing set. The number 5 does not change.
> 
> The lead's choices:
> - The state is made with a temporary index: each file of the work tree that git does not ignore, tracked or not, with no `evidence/`. The real index, `HEAD` and the work tree do not change. A commit with no change of a file keeps the state.
> - The log line (`onus-log.jsonl` in the git folder) gets the field `state`. A run whose state and failing set are those of the last line of the sprint gives the result and the note of that line, and writes no line. An old line with no `state` is a different state.
> - `blocked (no progress)`: this run and the 4 lines before it have the same failing set.
> - `verify` returns the state, for `onus run` (unit 4).
> 
> Test: in a fixture repository, 5 calls of `onus verify` on the same files give `fail`, never `blocked`, and the log gets one line. 5 runs, each on a different state with the same failing check, give `blocked (no progress)` at the 5th. A commit of the work with no file change keeps the state.

## Project tests: pass

`npm test`

## Passed

### 1-same-files-one-line.mjs: pass

Before, at the lock (1):
```
not met: run 5 of 5 on the same files: wanted exit 1 and "verify: fail", never blocked; got 1 verify: fail / 1 verify: fail / 1 verify: fail / 1 verify: fail / 3 verify: blocked (no progress)
```
Now (0):
```
5 x onus verify on the same files: fail each time, never blocked, 1 log line (state 8924129a5664)
```

### 2-states-no-progress.mjs: pass

Before, at the lock (1):
```
not met: wanted 5 log lines with 5 different values of "state"; got [null,null,null,null,null]
```
Now (0):
```
5 runs on 5 states with the same failing check: fail x4, then "verify: blocked (no progress)" (exit 3); 5 log lines with 5 states
```

### 3-commit-keeps-state.mjs: pass

Before, at the lock (1):
```
not met: wanted 1 log line with a "state" after verify, a commit with no file change, and verify again (same result); got 2 lines, states [null,null], results "verify: fail" then "verify: fail"
```
Now (0):
```
verify, commit with no file change, verify: still 1 log line (state 0f41cfae7cb0), result "verify: fail"
```

### 4-state-is-tree.mjs: pass

Before, at the lock (1):
```
not met: wanted the log line's "state" to be the tree id 3de1a1f35835949ceb47830a71773c792df0c792 (work tree, untracked files in, ignored files and evidence/ out); got undefined
```
Now (0):
```
state = tree id of the work tree with no evidence/ (3de1a1f35835); HEAD, index and work tree not changed
```

### 5-what-counts.mjs: pass

Before, at the lock (1):
```
not met: wanted log lines 1, 1 (ignored file), 1 (evidence/), 2 (untracked file, a new state); got 1, 2, 3, 4, states [null,null,null,null]
```
Now (0):
```
an ignored file and a file in evidence/ keep the state (no new line); an untracked file makes a new state (a new line)
```

### 6-same-state-repeats.mjs: pass

Before, at the lock (1):
```
not met: wanted, after blocked (no progress) on a logged state, one more run on it: "verify: blocked (no progress)", exit 3, no new line; got last line {"result":"blocked"}, then exit 3, "verify: blocked (no progress)", lines 5 -> 6
```
Now (0):
```
a run on the state of the last line repeats "blocked (no progress)" (exit 3) and writes no line
```

### 7-old-line.mjs: pass

Before, at the lock (1):
```
not met: wanted, after an old line with no "state" and the same failing set, a new line with a "state" and "fail"; got 2 lines, new state undefined, exit 1
```
Now (0):
```
an old log line with no state counts as a different state: a new line is written (state 8924129a5664)
```

### 8-failing-set-changes.mjs: pass

Before, at the lock (1):
```
not met: wanted 2 log lines with the same "state" and different failing sets; got 2 lines, [[null,["1-hello.sh","2-flag.sh"]],[null,["1-hello.sh"]]]
```
Now (0):
```
the same state with another failing set writes a new line (failing ["1-hello.sh","2-flag.sh"] -> ["1-hello.sh"])
```

### 9-verify-returns-state.mjs: pass

Before, at the lock (1):
```
not met: wanted verify() to return state bf7d1a7a51c8cf70ecffdc446e328cf94fe3489b; got undefined (keys: result, note, exit, failing, found, rows, tests, open)
```
Now (0):
```
verify() returns the state (bf7d1a7a51c8), the tree id of the work tree
```
