# Evidence: a1-ci

**pass** · 8 of 8 checks pass · head 34fc2ce · plan 1aa6eaf · lock 76970102e68b
2026-12-04T08:53:44.203Z · onus 0.5.0 · node v22.23.5 · runtime claude-code-cloud · model claude-fable-5-2

## Request

> Issue #127: `onus-verify.yml`: CI runs `onus verify` on the PR.
> 
> What: `.github/workflows/onus-verify.yml`, a reusable workflow: on a pull request, run `onus verify <sprint> --base <base> --require-evidence` for each sprint the PR touches, and set one status.
> 
> Owner's additions:
> - The workflow file used must be the one on the base branch, so the PR cannot change its own gate.
> - Known limit to solve: rewritten git history can fake a plan commit. The answer: CI remembers the lock of the first run.
> 
> Interface, chosen before the checks were written, so that the gate can be tried on a fixture with no GitHub:
> - The gate is one command: `onus ci --base <ref> [--memory <dir>]`, run at the PR head. The workflow only calls it.
> - A sprint `<s>` is touched when a path `acceptance/<s>/...` or `evidence/<s>.md` differs between the merge base of `<ref>` and `HEAD`, and `HEAD`.
> - For each touched sprint it does what `onus verify <s> --base <ref> --require-evidence` does. When more than one sprint is touched (a sprint branch that goes to `main`), `--base` is left out, because the work of an earlier sprint is before the plan commit of a later one.
> - Exit 0 only when each touched sprint passes; no touched sprint is exit 0. Else the exit code of verify (1 fail, 2 tamper, 3 blocked); tamper wins over fail. The last line of stdout starts with `ci: ` and names the result (`pass`, `fail`, `tamper` or `blocked`).
> - `--memory <dir>`: on the first run for a sprint, the command writes the identity of the sprint's first lock (the plan commit's lock) to the file `<dir>/<s>`. On a later run, a sprint whose first lock has another identity is `tamper`. A check added later with `onus lock --add` does not change that identity.
> 
> Done when:
> - On a fixture PR, a changed check fails the status.
> - A PR with no evidence file for its lock fails the status.
> - The workflow file used is the one on the base branch, so the PR cannot change its own gate.
> - On a fixture, a plan commit made again by rewritten history (the check weakened, the sprint locked again, a new plan commit, new evidence, all consistent) is refused on the second run with the same memory, and a run with honest work passes on the first and on the second run.
> - `.github/workflows/onus-verify.yml` is a reusable workflow (`workflow_call`) that calls `onus ci` with `--base` and `--memory`, and keeps the memory between runs.
> 
> Not in this issue: making the status required (#125), pictures in the evidence.

## Project tests: pass

`npm test`

## Passed

### 1-changed-check.mjs: pass

Before, at the lock (1):
```
not met: the honest PR: wanted exit 0 and a last line "ci: pass", got exit 1 and "" (onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint>)
```
Now (0):
```
onus ci passes an honest fixture PR and gives tamper (exit 2) when a locked check was changed
```

### 2-no-evidence.mjs: pass

Before, at the lock (1):
```
not met: the PR with its evidence: wanted exit 0 and a last line "ci: pass", got exit 1 and "" (onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint>)
```
Now (0):
```
onus ci gives fail (exit 1) with no evidence file and with evidence for another lock, and pass with it
```

### 3-base-branch-gate.mjs: pass

Before, at the lock (1):
```
not met: .github/workflows/onus-verify.yml is missing
```
Now (0):
```
onus.yml calls onus-verify.yml on pull_request_target; the gate script comes from outside the PR head; the token is read only
```

### 4-rewritten-history.mjs: pass

Before, at the lock (1):
```
not met: honest work, first run: wanted exit 0 and a last line "ci: pass", got exit 1 and "" (onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint>)
```
Now (0):
```
onus ci --memory passes honest work twice and gives tamper (exit 2) for a plan commit made again by rewritten history
```

### 5-workflow-file.mjs: pass

Before, at the lock (1):
```
not met: .github/workflows/onus-verify.yml is missing
```
Now (0):
```
onus-verify.yml is a workflow_call workflow that runs onus ci with --base and --memory and keeps the memory with a cache or an artifact
```

### 6-added-check-memory.mjs: pass

Before, at the lock (1):
```
not met: the first run: wanted exit 0 and a last line "ci: pass", got exit 1 and "" (onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint>)
```
Now (0):
```
onus ci --memory still passes, with the same identity, after a check was added with onus lock --add
```

### 7-touched-sprints.mjs: pass

Before, at the lock (1):
```
not met: a PR that touches no sprint: wanted exit 0 and a last line "ci: ", got exit 1 and "" (onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint>)
```
Now (0):
```
onus ci exits 0 with no touched sprint, passes a branch of two sprints, and gives tamper when one of the two is changed
```

### 8-memory-artifact.mjs: pass

Before, at the lock (1):
```
not met: the workflow uses actions/cache: a pull_request_target run cannot write the cache
```
Now (0):
```
onus-verify.yml keeps the memory as an artifact: before onus ci it reads the earlier artifacts through the API and names pull_request_target, after onus ci it uploads the memory under a name with the pull request number, with read-only contents and actions and no actions/cache
```
