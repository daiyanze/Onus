<div align="center">
<h1>Onus</h1>
<p><strong>Proof of done for coding agents.</strong> The burden of proof is on the agent.</p>
<p>
<a href="https://github.com/daiyanze/Onus/actions/workflows/check.yml"><img alt="check" src="https://github.com/daiyanze/Onus/actions/workflows/check.yml/badge.svg"></a>
<a href="package.json"><img alt="version" src="https://img.shields.io/github/package-json/v/daiyanze/Onus?label=version"></a>
<a href="#quick-start"><img alt="runtime: Claude Code" src="https://img.shields.io/badge/runtime-Claude%20Code-d97757"></a>
<a href="#quick-start"><img alt="runtime: Codex" src="https://img.shields.io/badge/runtime-Codex-412991"></a>
<a href="#quick-start"><img alt="runtime: Pi" src="https://img.shields.io/badge/runtime-Pi-555555"></a>
</p>
<p><a href="README.zh-CN.md">简体中文</a></p>
<p>
<a href="#quick-start">Quick start</a> · <a href="#how-one-request-goes">How it goes</a> · <a href="#features">Features</a> · <a href="#commands">Commands</a> · <a href="#workflows">Workflows</a> · <a href="#skills">Skills</a><br>
<a href="#setup">Setup</a> · <a href="#runtimes-for-onus-run">Runtimes</a> · <a href="#what-it-does-not-do">What it does not do</a> · <a href="#the-old-method">The old method</a> · <a href="#versions">Versions</a> · <a href="#sources">Sources</a>
</p>
</div>

A coding agent says "done" when the work is not done.
With Onus, the agent cannot say "done": a script runs each locked check and writes the evidence.
Three Agent Skills, one script with no dependency, and one GitHub workflow.
What was tried, and what was not: [VALIDATION.md](VALIDATION.md) and [`evidence/`](evidence).

## Quick start

You need a repository on GitHub, `git`, Node 22, and a coding agent.

**1. Install the plugin.** In Claude Code:

```text
/plugin marketplace add daiyanze/Onus
/plugin install onus@onus
```

Start the author and the writer as a named subagent type (for example `general-purpose`), not as a
fork. A fork gets the lead's whole conversation (measured, W1). In Claude (Cowork), add
`daiyanze/Onus` as a plugin marketplace, or upload `onus.plugin` (`npm run plugin`). For Codex, Pi
or another runtime, copy `skills/`, `scripts/` and `hooks/` into the project.

**2. Give one request.**

```text
/onus "add a --json flag to the export command"
```

The agent works with no person in the run. The result is a pull request with `evidence/<sprint>.md`
in its commits.

**3. Read the evidence.** `onus verify` prints one result line. This is a real run of this
repository:

```text
$ node scripts/onus.mjs verify g1-levels
verify: pass, 9 of 9 checks pass. Evidence: evidence/g1-levels.md
```

The first lines of [`evidence/g1-levels.md`](evidence/g1-levels.md) give the result, the levels and
the size. Then they say what no check proves. Read that part first. Then add the gate
([Setup](#setup)).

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

The author is a subagent with no context from the writer. It writes the checks in
`acceptance/<sprint>/`, and `COVERAGE.md` for what no check proves. `onus lock` refuses a check that
passes now. The checks and the lock go in one commit before any work: the plan commit. The lead (the
main session) then starts one writer, with `skills/onus/writer.md` as its brief and paths only. The
writer does not edit a check. A changed check, a deleted test, an added `skip` or a missing evidence
file fails the run.

## Features

A script holds each guarantee. No prompt text does, and no model decides a result.

| Feature | Command |
| --- | --- |
| The checks exist before the work, and fail then; the lock holds each hash, so a change is tamper | `onus lock <sprint>` |
| The evidence is what ran: the checks before and now, the tests, what no check proves | `onus verify <sprint>` |
| The loop outside the agent: start, verify, continue until pass | `onus run <sprint>` |
| The gate of a pull request, in a clean copy, where the agent cannot edit it | `onus ci --base <ref>` |
| The files and paragraphs of the work that no check depends on | `onus probe --base <ref>` |
| One line for each request of the branch, then the next action | `onus status` |
| An examiner with no writer context; a finding stays only as a failing check | `onus examine <sprint> --base <ref>` |
| The levels: each check states `surface`, `test` or `structure`; the evidence counts them | `onus lock` and `onus verify` |

## Commands

`onus` is `node scripts/onus.mjs`.

| Command | What it does |
| --- | --- |
| `onus lock <sprint>` | Lock the checks; each must fail now, by itself, with an exit code. A timeout, a signal, a check that cannot start, or exit 0 with no output is refused. `--tests` runs the tests one time and keeps the result in the lock (`testsAtLock`). `--no-tests`, `--add`, `--symptom`, `--removes`, `--approach`. `--keep <file>`: a behaviour check that passes now, for the approach `refactor` only. `--workflow <name>`: the project's own `.onus/workflows/<name>.md`; the plan commit must hold it |
| `onus verify <sprint>` | Run the checks, write the evidence. Exit 0 pass, 1 fail, 2 tamper, 3 blocked. `--hook` for a Stop hook |
| `onus run <sprint>` | The loop outside the agent: start, verify, continue until pass or blocked |
| `onus ci --base <ref>` | The gate of a pull request: each sprint it touches, the plan commit, the sprint note. `onus ci --setup "<command>"` runs the command in each clean copy, with `ONUS_ROOT` set to the repository |
| `onus probe <sprint>` or `onus probe --base <ref>` | A report, not a gate: the files of the work that no check depends on. `--blocks` also gives the paragraphs of added lines. In `scripts/onus-probe.mjs`. Exit 0 |
| `onus status [--all]` | One line for each request of the branch, then the next action. `--all`: each sprint with a lock |
| `onus examine <sprint> --base <ref>` | The examiner on the diff: `$ONUS_EXAMINER`, else a subagent. It writes `evidence/<sprint>/examine.md` |
| `onus tokens <sprint> <files>` | What each part cost and what it bought (Claude Code transcripts) |
| `onus note <file>` | Check a sprint note: 40 lines, its parts, its evidence |
| `onus spec` | Check `acceptance/SPEC.md`, the result of the spec survey |
| `onus workflow <file>` | Check a workflow file: five parts, a proof that can fail, a `Reply` of 6 lines at most |

## Workflows

A workflow is an opinion about one kind of work. The steps are the same; the proof differs. Each is
a file of 40 lines at most in [`skills/onus/workflows/`](skills/onus/workflows).

| Workflow | When | Proof |
| --- | --- | --- |
| `feature` (default) | new behaviour | each check fails before and passes after |
| `bugfix` | a reported defect | a check fails with the reported symptom before the fix |
| `examine` | a pull request or a diff to judge | each finding is a check that fails on that code |
| `sprint` | work too large for one pull request | one pull request and one note for each sprint; the owner merges it |

A project adds its own in `.onus/workflows/<name>.md`, from `TEMPLATE.md`.

## Skills

- **`onus`**: the entry. It takes the request, starts the author, and follows a workflow.
- **`spec`** (optional): the survey before a large project. At most 8 questions; the result is
  `acceptance/SPEC.md`.
- **`petition`**: report a problem with Onus itself, as a local draft that you send or not.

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

## Runtimes for `onus run`

`onus run` verifies first (`pass` or `blocked`: 0 starts, so a timer can call it again). Then it
starts the agent and continues the session with what did not pass. `$ONUS_SESSION` is a UUID kept in
the git folder: no id, the start command; an id, the continue command. An exit that left the work as
it was ends the run with `fail (the agent did no work)`. The prompt is in `$ONUS_PROMPT`.

| Runtime | Start | Continue the same session | Probe |
| --- | --- | --- | --- |
| Claude Code | `claude -p --permission-mode acceptEdits --session-id "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null` | `claude -p --permission-mode acceptEdits --resume "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null` | not confirmed yet |
| Codex | `codex exec "$ONUS_PROMPT"` | `codex exec resume --last "$ONUS_PROMPT"` | not confirmed yet |

```bash
node scripts/onus.mjs run <sprint> \
  --start 'claude -p --permission-mode acceptEdits --session-id "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null' \
  --continue 'claude -p --permission-mode acceptEdits --resume "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null'
```

The plugin also ships an optional Stop hook (`hooks/hooks.json`, `onus verify --hook`). On a branch
`onus/<sprint>`, it keeps the agent in one session until verify passes. A run with no screen needs permission flags: the Claude Code
row has them (`--permission-mode acceptEdits`, and `</dev/null` so that `claude -p` does not wait for
stdin). For another runtime, add its own. `ONUS_START` and `ONUS_CONTINUE` do the same as the two flags.

## What it does not do

- It does not make the checks good. The evidence says what no check proves; read that.
- It does not run the agent. `onus run` starts the runtime you have.
- It does not review code by reading it. `examine` keeps a finding only when a check fails for it.
- It does not refuse a merge without the ruleset of [Setup](#setup).
- It gives no guidance on how to write code. Use a skill pack for that beside it.

## The old method

Before version 0.6, Onus was a larger method: a charter, a long-run skill, an independent reviewer,
a planning skill. The bench showed its cost and no gain ([VALIDATION.md](VALIDATION.md)), so the
product kept one thing, the proof. The old skills are in `bench/legacy/skills/`, for the bench only;
the plugin does not ship them.

## Versions

The release version is in `package.json` and `.claude-plugin/plugin.json`; `npm run check` fails
when they differ. A skill has no version: its wording is named by its content hash,
`tr -d '\r' < SKILL.md | git hash-object --stdin`. A petition cites that hash.

## Sources

- Anthropic's harness articles: a list of features that each start as
  not passing; sprint contracts; an evaluator that no model argues with.
- [pstack](https://github.com/cursor/plugins/tree/main/pstack) by poteto:
  verify on the real surface; a playbook for each kind of work.
- Matt Pocock's [`grill-me`](https://github.com/mattpocock/skills): the
  interview of `spec`.
- The papers and posts behind each rule of the core are in
  [the plan](docs/plans/assurance-layer.md), "Method behind the core".
- [Agent Skills specification](https://agentskills.io/specification).
