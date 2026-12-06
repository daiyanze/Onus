Sprint N1, unit 3 (issue #302): the work states.

Plan: `docs/plans/assurance-layer.md`, revision 11, part B, item 5. Fault A4 of part A.

5. Work states. `onus verify` gives each run a state: the id of the git tree of the work tree as it is, with no `evidence/`. It writes a log line only when the state or the failing set is not that of the last line of the sprint. A run on the state of the last line gives the result and the note of that line. "No progress" is then 5 states in a row with the same failing set. The number 5 does not change.

The lead's choices:
- The state is made with a temporary index: each file of the work tree that git does not ignore, tracked or not, with no `evidence/`. The real index, `HEAD` and the work tree do not change. A commit with no change of a file keeps the state.
- The log line (`onus-log.jsonl` in the git folder) gets the field `state`. A run whose state and failing set are those of the last line of the sprint gives the result and the note of that line, and writes no line. An old line with no `state` is a different state.
- `blocked (no progress)`: this run and the 4 lines before it have the same failing set.
- `verify` returns the state, for `onus run` (unit 4).

Test: in a fixture repository, 5 calls of `onus verify` on the same files give `fail`, never `blocked`, and the log gets one line. 5 runs, each on a different state with the same failing check, give `blocked (no progress)` at the 5th. A commit of the work with no file change keeps the state.
