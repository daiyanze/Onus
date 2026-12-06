Sprint N1, unit 2 (issue #301): a result of its own, and the tests at the lock.

Plan: `docs/plans/assurance-layer.md`, revision 11, part B, items 3 and 4. Faults A2 and A3 of part A.

3. A result of its own. At `onus lock` and at `--add`, a check fails only when it ends by itself with an exit code that is not 0. These are refused, each with its reason: a timeout, a check that cannot start, a signal, and exit 0 with no output. A lock made before this rule stays valid.
4. Tests at the lock. With `--tests`, `onus lock` runs the command one time. It keeps the exit and the last lines in the lock (`testsAtLock`; the lock chain holds it fixed). If the command fails, the lock is made and one line warns: the tests fail before the work, and `onus verify` cannot pass until they pass. If the tests fail in `onus verify` and failed at the lock, the evidence says so. It also says if the output is the same. A lock with no `testsAtLock` counts as one whose tests passed.

The lead's choices:
- A refused check makes no lock. At `--add`, a refused check is not counted in `dropped`. The message names the file and the reason (`timeout`, `cannot start`, `signal`, or `no output`).
- The test command runs with the same timeout as the checks. `testsAtLock` is `{ "exit": <exit>, "output": "<last 20 lines>" }`.
- The warning line starts with `warning:` and says that the tests fail before the work and that `onus verify` cannot pass until they pass.
- In the evidence, under the failing project tests: one line that says the tests failed at the lock too, and if the output is the same or not.
- `onus ci` and the plan proof do not change for this.

Test: in a fixture repository, `onus lock` refuses a check that ends by a timeout (`--timeout 1` and a check that sleeps), a check that is killed by a signal, and a check that ends with exit 0 and no output; each refusal names its reason, and no `LOCK.json` is made. `onus lock --tests "<command that fails>"`: the lock is made, `testsAtLock` holds the exit, and the warning line is printed. `onus verify` with those tests still failing: the evidence says that they failed at the lock too, and that the output is the same. A change of `testsAtLock` after the plan commit gives `tamper`.
