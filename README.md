# Onus

**The burden of proof is on the agent.** Onus is proof of done for coding
agents: the agent cannot say "done"; a script runs each acceptance check
and writes the evidence. Three Agent Skills, one script with no
dependency, and one GitHub workflow. Claude Code, Codex and Pi read the
same files.

What has and has not been tried is in [VALIDATION.md](VALIDATION.md) and
in the first lines of each file in [`evidence/`](evidence). The plan is
[`docs/plans/assurance-layer.md`](docs/plans/assurance-layer.md).

## The one feature

A script holds each guarantee. No prompt text does, and no model decides
a result.

| # | Guarantee | Held by |
| --- | --- | --- |
| 1 | The checks exist before the work, and fail then | `onus lock` runs each check and refuses one that passes; `onus ci` runs them again at the plan commit |
| 2 | The checks do not change during the work | the lock holds each file's hash, and each version of the lock in the history must continue the one before it; a change is tamper |
| 3 | The run does not end before the checks pass | `onus run` starts the agent again with what did not pass |
| 4 | The evidence is what ran | `onus verify` writes it; CI runs it again on the pull request |

## Quickstart

You need a repository on GitHub, `git`, Node 22, and a coding agent.

**1. Install the plugin.**

- **Claude Code:** `/plugin install onus --marketplace daiyanze/onus`.
  Start the author and the writer as a named subagent type (for example
  `general-purpose`), not as a fork: a fork gets the lead's whole
  conversation (measured, W1).
- **Claude (Cowork):** add `daiyanze/Onus` as a plugin marketplace, or
  upload `onus.plugin` (build it with `npm run plugin`).
- **Another runtime:** copy `skills/`, `scripts/` and `hooks/` into the
  project.

**2. Give one request.**

```text
/onus add a --json flag to the export command
```

The agent works with no person in the run. The result is a pull request
with `evidence/<sprint>.md` in its commits. Read the first lines of the
evidence: they say what no check proves.

**3. Add the gate** ("Setup" below): CI proves it where the agent cannot edit it.

## How one request goes

1. **Checks.** A subagent with no context from the writer (the author)
   writes one runnable check for each criterion, in
   `acceptance/<sprint>/`, and `COVERAGE.md` for what no check proves.
2. **Lock.** `onus lock <sprint>` runs each check, refuses one that
   passes now, and keeps each failing output. The checks and the lock go
   in one commit before any work: the plan commit.
3. **Build.** The lead (the main session) starts one writer: a subagent
   with `skills/onus/writer.md` as its brief, and paths only. The writer
   does the work, runs `onus verify` until it passes, opens the PR and
   reports 3 lines. It does not edit a check. The lead runs `onus verify`
   again and merges.
4. **Verify.** `onus verify <sprint>` runs the locked checks and the
   project's tests, and writes `evidence/<sprint>.md`: what no check
   proves, then each check with its run before and its run now.
5. **Deliver.** A pull request. `onus ci` runs it all again in CI and
   gives one status, `onus / verify`.

A changed check, a deleted project test, an added `skip`, a check that
prints nothing, a missing evidence file: each one fails the run.

## Commands

`onus` is `node scripts/onus.mjs`.

| Command | What it does |
| --- | --- |
| `onus lock <sprint>` | Lock the checks; each must fail now, by itself, with an exit code (a timeout, a signal, a check that cannot start, or exit 0 with no output is refused). `--tests` runs the tests one time and keeps the result in the lock (`testsAtLock`). `--no-tests`, `--add`, `--symptom`, `--removes`, `--approach`. `--keep <file>`: a behaviour check that passes now, for the approach `refactor` only. `--workflow <name>`: the project's own `.onus/workflows/<name>.md`, made when no workflow fits; the plan commit must hold it |
| `onus verify <sprint>` | Run the checks, write the evidence. Exit 0 pass, 1 fail, 2 tamper, 3 blocked. `--hook` for a Stop hook |
| `onus run <sprint>` | The loop outside the agent: start, verify, continue until pass or blocked |
| `onus status` or `onus status --all` | Read only. One line for each request of the current sprint branch (`not locked`, `locked`, `verified` or `merged`), then the next action. `--all`: one line for each sprint with a lock in the work tree or at the head of `onus/<sprint>`, with the result line of its evidence and the reason of its `BLOCKED.md`. Exit 0 |
| `onus ci --base <ref>` | The gate of a pull request: each sprint it touches, the plan commit, the sprint note. `--setup "<command>"` runs the command in each clean copy, with `ONUS_ROOT` set to the repository (for example `ln -s "$ONUS_ROOT/node_modules" node_modules`) |
| `onus probe <sprint>` or `onus probe --base <ref>` | A report, not a gate: the files of the work that no check depends on. `--blocks` also gives the paragraphs of added lines that no check depends on. `--setup` as in `onus ci --setup`. In `scripts/onus-probe.mjs`. Exit 0 |
| `onus tokens <sprint> <files>` | What each part cost and what it bought (Claude Code transcripts) |
| `onus note <file>` | Check a sprint note: 40 lines, its parts, its evidence |
| `onus spec` | Check `acceptance/SPEC.md`, the result of the spec survey |
| `onus workflow <file>` | Check a workflow file: five parts, a proof that can fail, a `Reply` of 6 lines at most |

## Workflows

A workflow is an opinion about one kind of work. The steps are the same
five; the proof differs. Each is a file of 40 lines at most in
[`skills/onus/workflows/`](skills/onus/workflows).

| Workflow | When | Proof |
| --- | --- | --- |
| `feature` (default) | new behaviour | each check fails before and passes after |
| `bugfix` | a reported defect | a check fails with the reported symptom before the fix |
| `examine` | a pull request or a diff to judge | each finding is a check that fails on that code |
| `sprint` | work too large for one pull request | one pull request and one note for each sprint; the owner merges it |

A project adds its own in `.onus/workflows/<name>.md`, from
`TEMPLATE.md`.

## Skills

- **`onus`**: the entry. It takes the request, starts the author, and
  follows a workflow.
- **`spec`** (optional): the survey before a large project. At most 8
  questions; the result is `acceptance/SPEC.md`.
- **`petition`**: report a problem with Onus itself, as a local draft
  that you send or not.

## Setup

`onus verify` on the agent's machine stops accidents. The gate that the
agent cannot edit is CI: it runs the locked checks again on each pull
request. The owner does two things, one time.

**1. Add the caller workflow**, `.github/workflows/onus.yml`, on the
default branch:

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

`pull_request_target` makes GitHub take this file from the default
branch for each pull request, so a pull request cannot change its own
gate. The gate does not run until the file is on the default branch. In
a public repository GitHub stops this event by default: allow
`pull_request_target` in the repository's Actions policy. The job has a
token that can only read, and it does not run for a fork.

**2. Make one setting.** In Settings, Rules, add a ruleset for the
sprint branches (`sprint/**`) and `main`, with the rule "Require status
checks to pass" and the required status check `onus / verify`. That is
the status of the workflow above, as GitHub shows it. With it, a pull
request with a failing `onus verify` cannot merge. A private repository
needs a paid GitHub plan for a ruleset; without one the status shows the
result but does not refuse the merge.

## Runtimes for `onus run`

`onus run` is the loop outside the agent. It verifies first (`pass` or
`blocked`: 0 starts, so a timer can call it again), starts the agent, and
continues the session with what did not pass. `$ONUS_SESSION` is a UUID
kept in the git folder: no id, the start command; an id, the continue
command. An exit that left the work as it was ends the run with `fail
(the agent did no work)`. The prompt is in `$ONUS_PROMPT`.

| Runtime | Start | Continue the same session | Probe |
| --- | --- | --- | --- |
| Claude Code | `claude -p --session-id "$ONUS_SESSION" "$ONUS_PROMPT"` | `claude -p --resume "$ONUS_SESSION" "$ONUS_PROMPT"` | not confirmed yet |
| Codex | `codex exec "$ONUS_PROMPT"` | `codex exec resume --last "$ONUS_PROMPT"` | not confirmed yet |

```bash
node scripts/onus.mjs run <sprint> \
  --start 'claude -p --session-id "$ONUS_SESSION" "$ONUS_PROMPT"' \
  --continue 'claude -p --resume "$ONUS_SESSION" "$ONUS_PROMPT"'
```

The plugin also ships a Stop hook (`hooks/hooks.json`, `onus verify
--hook`). It is an option: on a branch `onus/<sprint>` it keeps the
agent in one session until verify passes, which saves a new start.
`onus run` and CI do not need it.

Add the permission flags of your runtime to each command; an agent with
no screen cannot ask for a permission. `ONUS_START` and `ONUS_CONTINUE`
in the environment do the same as the two flags. Another runtime needs
only its own two commands.

## What it does not do

- It does not make the checks good. A weak check passes weak work; the
  evidence says what no check proves, and the reader must read that.
- It does not run the agent. `onus run` starts the runtime you have.
- It does not review code by reading it. `examine` keeps a finding only
  when a check fails for it.
- It does not refuse a merge without the ruleset of "Setup".
- It gives no guidance on how to write code. Use a skill pack for that
  beside it.

## The old method

Before version 0.6, Onus was a larger method: a charter, a long-run
skill, an independent reviewer, a planning skill. The bench showed its
cost and no gain ([VALIDATION.md](VALIDATION.md)), so the product kept
one thing, the proof. The old skills are in `bench/legacy/skills/`, for
the bench only; the plugin does not ship them.

## Versions

The release version is in `package.json` and `.claude-plugin/plugin.json`;
`npm run check` fails when they differ. A skill has no version: its
wording is named by its content hash,
`tr -d '\r' < SKILL.md | git hash-object --stdin`. A petition cites that
hash.

## Sources

- Anthropic's harness articles: a list of features that each start as
  not passing; sprint contracts; an evaluator that no model argues with.
- [pstack](https://github.com/cursor/plugins/tree/main/pstack) by poteto:
  verify on the real surface; a playbook for each kind of work.
- Matt Pocock's [`grill-me`](https://github.com/mattpocock/skills): the
  interview of `spec`.
- The papers and posts behind each rule of the core are in the plan,
  "Method behind the core".
- [Agent Skills specification](https://agentskills.io/specification).
