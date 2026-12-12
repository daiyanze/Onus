<div align="center">
<h1>Onus</h1>
<p><strong>Proof of done for coding agents.</strong> The burden of proof is on the agent.</p>
<p>
<a href="https://github.com/daiyanze/Onus/actions/workflows/check.yml"><img alt="check" src="https://github.com/daiyanze/Onus/actions/workflows/check.yml/badge.svg"></a>
<a href="package.json"><img alt="version" src="https://img.shields.io/github/package-json/v/daiyanze/Onus?label=version"></a>
</p>
<p><a href="README.zh-CN.md">简体中文</a></p>
</div>

A coding agent will tell you the task is done. Whether it did what you asked is a different question, and most of the time the only one answering it is the agent itself.

Onus is a personal skill set for coding agents, built around one feature: acceptance. Before any code is written, the agent turns the request into checks that can be run, and the checks are locked in a commit. Then the agent does the work, and a script, not a model, runs the checks and says whether they pass. If they fail, the agent goes back to work.

What you get at the end is a pull request with an evidence file in it: what each check printed at the lock and what it prints now, the result of your project's tests, and a plain list of what no check proves.

It is a few Agent Skills, a Node script with no dependencies, an optional Stop hook for Claude Code and an optional CI gate for GitHub.

## See it in action

Onus is built with Onus, so this repository holds real runs. Here is one, [`evidence/test-check.md`](evidence/test-check.md). The request asked that a project's own test file can be an acceptance check, and that a change to that file after the lock is tamper.

Before any code was written, the request became six checks, and each had to fail, because the feature did not exist yet. This is check 2, as the evidence file records it: what it printed at the lock, and what it prints now. The number in brackets is its exit code. The commit that holds the locked checks is "the plan commit".

```text
### 2-tamper.mjs: pass

Before, at the lock (1):
not met: before the test file changes, onus verify s1 ended with exit 2: verify: tamper, 0 of 0 checks pass. Evidence: evidence/s1.md | tamper: the plan commit holds work: test/app.test.mjs
Now (0):
A change to a named test file after the lock, or its removal, is tamper in onus verify (exit 2) and in onus ci; the line names the file.
```

The evidence file opens with the result:

```text
**pass** · 6 of 6 checks pass · head 6b59821 · plan b5290ff · lock 8f142ca38bea
Levels, stated by the author (no script sees if a check drives the real thing): 5 surface, 0 test, 1 structure.
```

Right below the result, before anything else, it says what the checks do not prove. Two of its five lines:

```text
## No check proves these
- not covered: A check with no `test:` line behaves as before. (The tests of `scripts/` and each locked check of this repository hold it.)
- not verified: `skills/onus/SKILL.md`, `skills/lead/SKILL.md` and `docs/reference.md` state the `// test: <path>` line and what it does. (Check 6 sees the form in the text; it cannot see that the sentences are right.)
```

That is the product: you read a page like this one and decide for yourself. You do not take "done" on trust.

## Quick start

You need a git repository, Node 22 or later and Claude Code. Install the plugin:

```text
/plugin marketplace add daiyanze/Onus
/plugin install onus@onus
```

Then give it one request:

```text
/onus "add a --json flag to the export command"
```

The agent works on a branch `onus/<name>`. When it finishes, you get a pull request with `evidence/<name>.md` in its commits. Open that file first. If a criterion cannot be met, the agent writes `BLOCKED.md` (which criterion, what is missing, what it tried) and stops.

To see the checks before the work starts, say so in the request. The agent locks with `onus lock --confirm`, shows you the list of checks and what they do not cover, and waits. Your answer goes into `CONFIRMED.md` in the plan commit, and the evidence quotes it.

## How it works

```mermaid
flowchart TD
  R["Your request"] --> C["Write one check for each criterion"]
  C --> L["onus lock: the plan commit"]
  L --> I["Do the work"]
  I --> V{"onus verify"}
  V -- fail --> I
  V -- pass --> E["PR with evidence"]
  V -- blocked --> B["BLOCKED.md: stop and report"]
  E --> G["onus ci: the gate, in a clean copy"]
```

1. **Checks.** In one session, the agent writes one runnable check for each criterion, in `acceptance/<name>/`, before it designs the work. It also writes `COVERAGE.md`: each sentence of the request that no check proves. A check states its level in its first lines (`surface`, `test` or `structure`), and it can state a folder (`// cwd: lib`) and variables (`// env: NAME=value`).
2. **Lock.** `onus lock` runs each check and refuses one that passes now, or that fails for a wrong reason (a timeout, a check that cannot start, exit 0 with no output). It writes the hash of each check, and the result of your tests, in `LOCK.json`. The checks go into one commit before any work: the plan commit. A check can name one of your project's test files (`// test: test/login.test.mjs`); the lock then holds that file's content too.
3. **Work.** The agent does the work with the tools and skills it already has. It does not edit a locked check.
4. **Verify.** `onus verify` runs every locked check and your tests, and writes the evidence. Exit codes: 0 pass, 1 fail, 2 tamper, 3 blocked. Tamper is a changed or deleted check, a changed named test file, a deleted test, an added `skip`, or work in the plan commit.
5. **A wrong check.** The agent does not bend the work to a wrong check. It voids it with `onus lock --void <file> --reason "..."`, and `--replace <file>` when a correct check can take its place; the replacement must fail at the plan commit too. The lock keeps the void, and the evidence and the PR list it.
6. **Gate.** `onus ci --base <ref>` runs each sprint that a pull request touches again, in a clean copy of the repository. A reusable workflow, `.github/workflows/onus-verify.yml`, runs it from the base branch, where the pull request cannot edit it. A locked check that no longer holds for a good reason can be retired in `acceptance/RETIRED.md`, one line with the reason for each check or sprint.

On the agent's machine, a change to a locked check is detected, not prevented. What stops a merge is the CI gate as a required status check, and the repository owner sets that up one time: see [Setup](docs/reference.md#setup). Without it, Onus reports and does not enforce.

The plugin also ships a Stop hook. On a branch `onus/<name>`, it keeps a Claude Code session from ending until `onus verify` passes. It lets the session end while it waits for your `--confirm` answer.

## The skills

| Skill | What it does |
| --- | --- |
| `onus` | The core: one session writes the checks, locks them, does the work and verifies. No subagent. |
| `lead` | The full method, only when you ask for it: an author in a separate context (a subagent) writes the checks, and the main session does the work. A writer subagent only on your ask or in a sprint of more than one request. Workflows for a feature, a bug fix, judging a diff, and a sprint of several pull requests; approaches such as `refactor` and `root-cause`. |
| `spec` | A survey before a large project: at most 8 questions, the result in `acceptance/SPEC.md`. |
| `petition` | A draft report when something in Onus itself gets in the way. |

The commands, their flags and the workflows are in the [reference](docs/reference.md).

## What is shown, and what is not

- [`evidence/`](evidence) has 20 evidence files, one for each sprint that this repository keeps, each with the result `pass`. An agent wrote both the checks and the work of each one, in this repository only. Onus has not been used on another repository yet.
- There is no measured proof that the core gives better results than a plain prompt. In the bench runs (removed on 2026-12-11, see [VALIDATION.md at `b238fe2`](https://github.com/daiyanze/Onus/blob/b238fe2/VALIDATION.md)), `lead` with a writer subagent cost 4 to 6 times a plain session, with no gain in quality on those task sets. That is why the core is small.
- The same session writes the checks and the code, so a check can share a mistake with the work. `lead` gives the checks a separate context; that keeps the two from sharing notes, and it does not give them different blind spots.
- A pass means that the locked checks passed, not that the code is correct, secure or free of bugs. The checks may not cover the whole request; `COVERAGE.md` and the evidence say what they leave out.
- Onus costs extra tokens: the agent writes the checks, and each verify runs the checks and your tests again.
- Onus does not tell the agent how to write code, and it does not review code by reading it.

## Supported agents

| Agent | How to install | Status |
| --- | --- | --- |
| Claude Code | The two `/plugin` commands of [Quick start](#quick-start) | Used: this repository is built this way. `onus run`, the loop outside the agent, had one [trial run](https://github.com/daiyanze/Onus/blob/b238fe2/docs/trial/README.md) (Claude Code 2.1.323, 2026-12-07). |
| Claude (Cowork) | Add `daiyanze/Onus` as a plugin marketplace, or upload `onus.plugin` (`npm run plugin`) | Not tried. |
| Codex, Pi | Copy `skills/`, `scripts/` and `hooks/` into your project | Not tried on a machine. The Stop hook is written for the Claude Code plugin. |

## Documentation

- [Reference](docs/reference.md): the commands and their flags, the workflows, the setup of the CI gate, the runtimes for `onus run`, the versions.
- [`skills/`](skills): the skills, as the agent reads them.
- [`evidence/`](evidence) and [`acceptance/`](acceptance): the evidence and the locked checks of each piece of work in this repository.
- Older material (the bench, `VALIDATION.md`, the plans, the evidence of the old sprints) was removed on 2026-12-11. It is at commit [`b238fe2`](https://github.com/daiyanze/Onus/tree/b238fe2).
