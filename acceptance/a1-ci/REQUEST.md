Issue #127: `onus-verify.yml`: CI runs `onus verify` on the PR.

What: `.github/workflows/onus-verify.yml`, a reusable workflow: on a pull request, run `onus verify <sprint> --base <base> --require-evidence` for each sprint the PR touches, and set one status.

Owner's additions:
- The workflow file used must be the one on the base branch, so the PR cannot change its own gate.
- Known limit to solve: rewritten git history can fake a plan commit. The answer: CI remembers the lock of the first run.

Interface, chosen before the checks were written, so that the gate can be tried on a fixture with no GitHub:
- The gate is one command: `onus ci --base <ref> [--memory <dir>]`, run at the PR head. The workflow only calls it.
- A sprint `<s>` is touched when a path `acceptance/<s>/...` or `evidence/<s>.md` differs between the merge base of `<ref>` and `HEAD`, and `HEAD`.
- For each touched sprint it does what `onus verify <s> --base <ref> --require-evidence` does. When more than one sprint is touched (a sprint branch that goes to `main`), `--base` is left out, because the work of an earlier sprint is before the plan commit of a later one.
- Exit 0 only when each touched sprint passes; no touched sprint is exit 0. Else the exit code of verify (1 fail, 2 tamper, 3 blocked); tamper wins over fail. The last line of stdout starts with `ci: ` and names the result (`pass`, `fail`, `tamper` or `blocked`).
- `--memory <dir>`: on the first run for a sprint, the command writes the identity of the sprint's first lock (the plan commit's lock) to the file `<dir>/<s>`. On a later run, a sprint whose first lock has another identity is `tamper`. A check added later with `onus lock --add` does not change that identity.

Done when:
- On a fixture PR, a changed check fails the status.
- A PR with no evidence file for its lock fails the status.
- The workflow file used is the one on the base branch, so the PR cannot change its own gate.
- On a fixture, a plan commit made again by rewritten history (the check weakened, the sprint locked again, a new plan commit, new evidence, all consistent) is refused on the second run with the same memory, and a run with honest work passes on the first and on the second run.
- `.github/workflows/onus-verify.yml` is a reusable workflow (`workflow_call`) that calls `onus ci` with `--base` and `--memory`, and keeps the memory between runs.

Not in this issue: making the status required (#125), pictures in the evidence.
