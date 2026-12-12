# Onus reference

The reference for [Onus](../README.md): the commands and their flags, the skills, the setup of the CI
check, the versions and the sources. The README is the entry; this file holds the detail. It uses the
names of the code: the author is the agent that writes the acceptance checks, the writer is the agent
that implements, the lead is the main session, a lock is the freeze of the checks, the plan commit
holds the checks and the lock, tamper is a change to a locked check, the gate is the required check
before a merge, and a sprint is one request with its checks.

[How one request goes](#how-one-request-goes) · [Features](#features) · [Commands](#commands) · [Skills](#skills) · [Install](#install) · [Setup](#setup) · [Versions](#versions) · [Sources](#sources)

## How one request goes

```mermaid
flowchart LR
  R["Request"] --> A["Author: one check per criterion"]
  A --> L["onus lock"]
  L --> P["Plan commit"]
  P --> W["Writer does the work"]
  W --> V["onus verify"]
  V -- fail --> W
  V -- pass --> E["evidence/sprint.md"]
  E --> PR["PR"]
  PR --> CI["onus ci: one status, onus / verify"]
```

The core, the skill `onus`, does these steps in one session: the session writes the checks, locks
them, does the work and verifies, with no subagent.

In the skill `lead`, the author is a subagent with no context from the writer. It writes the checks in
`acceptance/<sprint>/`, and `COVERAGE.md` for what no check proves. `onus lock` refuses a check that
passes now. The checks and the lock go in one commit before any work: the plan commit. The lead (the main session) then does the work itself, as the writer, with `skills/lead/writer.md`
as its brief. It starts a writer subagent only when the person asks for one, or in a sprint of more
than one request. The writer does not edit a check. A changed check, a deleted test, an added `skip` or a missing evidence
file fails the run.

## Features

A script holds each guarantee. No prompt text does, and no model decides a result.

| Feature | Command |
| --- | --- |
| The checks exist before the work, and fail then; the lock holds each hash, so a change is tamper | `onus lock <sprint>` |
| The evidence is what ran: the checks before and now, the tests, what no check proves | `onus verify <sprint>` |
| The gate of a pull request, in a clean copy, where the agent cannot edit it | `onus ci --base <ref>` |
| The files and paragraphs of the work that no check depends on | `onus probe --base <ref>` |
| One line for each request of the branch, then the next action | `onus status` |
| A check states its folder and its variables in its first 5 lines: `// cwd: <folder>` (a folder of the repository, relative to the root) and `// env: NAME=value` (one line for each; `$ONUS_ROOT` in a value is the root). `onus lock` refuses a cwd that is not in the repository | `onus lock`, `onus verify` and `onus ci` |
| A check names the test files that it runs in its first 5 lines: `// test: <path>` (a file of the repository, relative to the root, not in `acceptance/`). The lock holds the content of each file, and the plan commit can hold the file. A change to the file after the lock, or its removal, is tamper. A voided check releases its files | `onus lock`, `onus verify` and `onus ci` |
| A wrong locked check is voided with a reason, and a replacement that fails at the plan commit; the lock chain keeps the void | `onus lock <sprint> --void <file>` |

## Commands

`onus` is `node scripts/onus.mjs`.

| Command | What it does |
| --- | --- |
| `onus lock <sprint>` | Lock the checks; each must fail now, by itself, with an exit code. A timeout, a signal, a check that cannot start, or exit 0 with no output is refused. `--tests` runs the tests one time and keeps the result in the lock (`testsAtLock`). `--no-tests`, `--add <file>`, `--symptom "<text>"`, `--removes <path>`. `--workflow <name>`: the plan commit may also hold `.onus/workflows/<name>.md`. `--void <file> --reason "<text>" [--replace <file>]`: void one locked check that fails now; the reason is one line. A check that passes now is voided only with `--replace`: for a check that depends on time or on the machine. The replacement is a new check file of the sprint: it must fail in a clean copy of the plan commit with the sprint folder of the work tree, and state the level of the voided check (`// level:`) or a stronger one. The lock keeps the void; `onus verify` and `onus ci` do not run the voided check and run the replacement; the evidence lists each void. In the skill `lead`, only the lead runs it. `--confirm`: the person looks at the checks one time before the work. The lock states that it wants a confirmation, and `onus lock` prints the list: each check with its level and what it proves, then what no check proves. The agent shows the list and stops. `--confirmed "<the person's words>"` then writes `acceptance/<sprint>/CONFIRMED.md` with the id of the lock, the date and the words; it goes in the plan commit. `onus verify` and `onus ci` say tamper when the plan commit does not hold it, and the evidence has the words. A lock that is made again needs a new confirmation. The script cannot prove that a person wrote the words: it records them, and the evidence and the PR show them |
| `onus verify <sprint>` | Run the checks, write the evidence. Exit 0 pass, 1 fail, 2 tamper, 3 blocked. `--timeout <seconds>`, `--require-evidence`, `--fresh` (a state that passed before runs nothing again without it). `--hook` for a Stop hook. With `--base <ref>`, a test file deleted, or given a test mark, since the plan commit is not tamper when the base has the head's content for it (a deleted file: the base does not have it either) and the plan commit does not: a merge of the base brought the change |
| `onus ci --base <ref>` | The gate of a pull request: each sprint it touches, and the plan commit. A locked check on a line `- acceptance/<sprint>/<file>:` of `acceptance/RETIRED.md` runs at no step, is not a failure, and one line names it as retired. A line `- acceptance/<sprint>/:` retires each locked check of that sprint. The base goes to the test-file rule of `onus verify --base` for each sprint, also when the pull request touches two sprints or more. `onus ci --setup "<command>"` runs the command in each clean copy, with `ONUS_ROOT` set to the repository |
| `onus probe <sprint>` or `onus probe --base <ref>` | A report, not a gate: the files of the work that no check depends on. `--blocks` also gives the paragraphs of added lines. In `scripts/onus-probe.mjs`. Exit 0 |
| `onus status [--all]` | One line for each request of the branch, then the next action. `--all`: each sprint with a lock |

## Skills

- **`onus`**: the entry, and the core. One session writes the checks, locks them, does the work and verifies.
- **`lead`** (optional): the full method. It starts the author, and does the work. With a writer subagent too, it cost 4 to 6 times more.

## Install

In Claude Code:

```text
/plugin marketplace add daiyanze/Onus
/plugin install onus@onus
```

With the skill `lead`, start the author (and a writer subagent, when there is one) as a named subagent type (for example `general-purpose`), not as a
fork. A fork gets the lead's whole conversation. In Claude (Cowork), add
`daiyanze/Onus` as a plugin marketplace, or upload `onus.plugin` (`npm run plugin`). For Codex, Pi
or another runtime, copy `skills/`, `scripts/` and `hooks/` into the project.

The plugin also ships an optional Stop hook (`hooks/hooks.json`, `onus verify --hook`). On a branch
`onus/<sprint>`, it keeps the agent in one session until verify passes.

## Setup

`onus verify` on the agent's machine stops accidents. The gate that the agent cannot edit is CI: it
runs the locked checks again on each pull request. The owner does two things, one time.

**1. Add the caller workflow**, `.github/workflows/onus.yml`, on the default branch:

```yaml
name: onus
on: pull_request_target
permissions:
  contents: read
  actions: read
jobs:
  onus:
    uses: daiyanze/Onus/.github/workflows/onus-verify.yml@main
    # with:
    #   setup: npm ci        # when the checks or the tests need it
    #   require-sprint: true # a PR that changes code must bring a sprint
```

With `pull_request_target`, GitHub takes this file from the default branch, so a pull request cannot
change its own gate. The gate does not run until the file is on the default branch. In a public
repository, allow `pull_request_target` in the Actions policy. The job has a token that can only
read, and it does not run for a fork.

**2. Make one setting.** In Settings, Rules, add a ruleset for the sprint branches (`sprint/**`) and
`main`, with the rule "Require status checks to pass" and the required status check `onus / verify`.
Then a pull request with a failing `onus verify` cannot merge. A private repository needs a paid
GitHub plan for a ruleset.

## Versions

The release version is in `package.json` and `.claude-plugin/plugin.json`; `npm run check` fails
when they differ. A skill has no version: its wording is named by its content hash,
`tr -d '\r' < SKILL.md | git hash-object --stdin`.

## Sources

- Anthropic's harness articles: a list of features that each start as
  not passing; sprint contracts; an evaluator that no model argues with.
- [pstack](https://github.com/cursor/plugins/tree/main/pstack) by poteto:
  verify on the real surface.
- The papers and posts behind each rule of the core are in
  [the plan](https://github.com/daiyanze/Onus/blob/b238fe2/docs/plans/assurance-layer.md), "Method behind the core".
- [Agent Skills specification](https://agentskills.io/specification).
