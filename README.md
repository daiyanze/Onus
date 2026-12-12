<div align="center">
<h1>Onus</h1>
<p><strong>Proof of done for coding agents.</strong> The burden of proof is on the agent.</p>
<p><a href="README.zh-CN.md">简体中文</a></p>
</div>

A coding agent will tell you the task is done. Onus makes it prove it. Before any code is written, the agent turns the request into checks that can be run, and the checks are locked in a commit. Then the agent does the work, and a script, not a model, runs the checks and says whether they pass.

Onus is one core Agent Skill (`skills/onus/SKILL.md`), three helper skills, one Node script with no dependencies (`scripts/onus.mjs`), an optional Stop hook for Claude Code and an optional CI gate for GitHub.

## Quick start

You need a git repository, Node 22 or later and Claude Code:

```text
/plugin marketplace add daiyanze/Onus
/plugin install onus@onus
/onus "add a --json flag to the export command"
```

The agent works on a branch `onus/<sprint>` and opens a pull request with the report of `onus verify`. To see the checks before the work starts, say so: the agent locks with `--confirm`, shows you the list and waits for your answer. For Codex or Pi, copy `skills/`, `scripts/` and `hooks/` into your project.

## How it works

1. **Checks.** The agent writes one runnable check for each criterion in `acceptance/<sprint>/`, with the request in `REQUEST.md`. A check passes only with exit 0 and some output. Its first 5 lines can state a folder (`// cwd: lib`), variables (`// env: NAME=value`) and a project test file that it runs (`// test: test/login.test.mjs`).
2. **Lock.** `onus lock` runs each check and refuses one that passes now, or that fails for a wrong reason (a timeout, a check that cannot start, exit 0 with no output). It writes the hashes of the checks, the helper files and the named test files to `LOCK.json`. The checks go into one commit before any work: the plan commit.
3. **Work.** The agent does the work. It does not edit a locked check.
4. **Verify.** `onus verify` runs every check and your tests and prints a short report. Exit codes: 0 pass, 1 fail, 2 tamper, 3 blocked.
5. **Gate.** `onus ci --base <ref>` runs each sprint that a pull request touches in clean copies: each check fails at the plan commit and passes at the head, and nothing was tampered with.

Tamper is a check, helper or named test file changed after the lock, a lock that changed, a plan commit that holds work, work before the plan commit, a deleted test, an added `skip` or `only`, a check that passes at the plan commit, or a changed test that passes before and after the work. A wrong check is voided with `onus void`, never edited.

## Helper skills

| Skill | What it does |
| --- | --- |
| `checks` | Used by `/onus` at step 2: lists each requirement (also the implied ones) in `COVERAGE.md` as check, test or none, and makes each check fail for the cheapest wrong change. The lock holds the list. |
| `/onus:blast-radius` | What the change could break outside the diff, with the one safety fact proven by a run. A risk becomes a project test. |
| `/onus:correct` | Mistakes that agents repeat become architecture, types, a lint or a test; each fix is a sprint whose check replays a real past mistake. |

`blast-radius` and `correct` are adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack) (MIT, Lauren Tan); the license is in their folders. You start them; the agent does not.

## Commands

| Command | What it does |
| --- | --- |
| `onus lock <sprint> --tests "<cmd>" \| --no-tests [--confirm]` | Lock the checks; each must fail now. `--confirm` prints the list for the person and stops. |
| `onus lock <sprint> --add <file>` | Add one check; it must fail now. |
| `onus lock <sprint> --confirmed "<words>"` | After `--confirm`: write `CONFIRMED.md` before the plan commit. |
| `onus verify <sprint> [--base <ref>] [--timeout <s>]` | Run the tamper rules, the checks and the tests. `--hook`: the Stop hook. |
| `onus ci --base <ref> [--setup "<cmd>"]` | The gate of a pull request, in clean copies; `--setup` runs in each copy. |
| `onus void <sprint> <file> --reason "<text>" [--replace <file>]` | Take a wrong check out of the run. A check that passes needs `--replace`. |

`verify` and `ci` print markdown and append it to `$GITHUB_STEP_SUMMARY` when it is set. A locked check that no longer holds for a good reason is retired in `acceptance/RETIRED.md`, one line `- acceptance/<sprint>/<file>: <reason>` (or `- acceptance/<sprint>/: <reason>` for a whole sprint); `onus ci` does not run it.

The Stop hook (`hooks/hooks.json`) keeps a session on a branch `onus/<sprint>` going until `onus verify` passes or is blocked. It lets the session stop while a `--confirm` list waits for the person.

## Setup of the gate

On the agent's machine a change to a locked check is detected, not prevented. To stop a merge, add `.github/workflows/onus.yml` on the default branch:

```yaml
name: onus
on: pull_request_target
permissions:
  contents: read
jobs:
  onus:
    uses: daiyanze/Onus/.github/workflows/onus-verify.yml@main
    # with:
    #   setup: npm ci   # runs in each clean copy
```

GitHub takes this file from the default branch, so a pull request cannot change its own gate. In a public repository, allow `pull_request_target` in the Actions policy. Then add a ruleset with the required status check `onus / verify`.

## Limits

- A pass means that the locked checks passed, not that the code is correct or secure. The checks may not cover the whole request.
- The same session writes the checks and the code, so a check can share a mistake with the work. A separate author is possible on request (see the skill); in the bench it cost 4 to 6 times more with no measured gain.
- There is no measured proof that Onus gives better results than a plain prompt.
