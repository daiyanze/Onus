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

Onus is a small plugin for the coding agent you already use. You give it a request. Before any code is written, a second agent turns the request into acceptance checks that can be run, and those checks are frozen. Your agent then does the work, and a script, not a model, runs the checks and says whether they pass. If they fail, the agent goes back to work.

What you get at the end is a pull request with an evidence file in it: what each check printed before the work and what it prints now, the result of your project's tests, and a plain list of what remains unverified.

Under the hood it is four Agent Skills, one script with no dependencies, and an optional CI check for GitHub.

## See it in action

Onus is built with Onus, so this repository is full of real runs. Here is one of them, [`evidence/g3-size.md`](https://github.com/daiyanze/Onus/blob/b238fe2/evidence/g3-size.md), from the request to the evidence. The request asked for a new line in the evidence file itself:

> `onus verify` writes one line in the evidence: the lines added, the lines removed and the files changed between the plan commit and the head. Files in `acceptance/` and `evidence/` are not counted. There is no limit: the line changes no result. …

Before any code was written, the request became four checks, and each of them had to fail, because the feature did not exist yet. This is the first one, `1-size-line.mjs`, as the evidence file records it: what it printed when it was frozen, and what it prints now that the work is done. The number in brackets is its exit code. In the file's own words, the freeze is "the lock", and the commit that holds the frozen checks is "the plan commit".

```text
### 1-size-line.mjs: pass
Before, at the lock (1):
not met: after work A, the evidence has 0 lines that give 9 lines added, 5 removed, 2 files changed; wanted 1. Lines with a file count: []
Now (0):
onus verify writes one size line in the evidence, plan commit to head, acceptance/ and evidence/ not counted: Size: 17 lines added, 5 removed, 3 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)
```

The agent did the work, and the script ran all four checks again. The evidence file opens with the result, and, since this was the feature being built, with the new size line:

```text
**pass** · 4 of 4 checks pass · head c2f5514 · plan c6044ba · lock ea97fb3b571a
Size: 93 lines added, 4 removed, 3 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)
```

Right below the result, before anything else, the file says what the checks do not prove. Two of its four lines:

```text
## No check proves these
- not verified: There is no limit: the line changes no result. (Check 2 sees one large change, 2459 lines added in 61 files, give pass; no check can try every size.)
- not verified: Each new rule has a test in `scripts/`. (Check 4 sees passing tests, with at least 2 tests named "size" in a file that imports onus-more.mjs or onus-probe.mjs; it cannot map each rule to a test.)
```

That is the whole product: you read a page like this one and decide for yourself, and you never have to take "done" on trust.

## Why Onus?

Agents are good at writing code and poor witnesses to their own work. Onus is an acceptance layer for work that runs with no person watching. It settles what "done" means before the work starts, and it does not take the agent's word for the result.

| What you may already have | What it gives you | What Onus adds |
| --- | --- | --- |
| A coding agent that judges its own work | The agent reads the request, writes the code and decides when it is done. | The verdict comes from a script that runs the checks. No model decides the result. |
| An agent that writes its own tests | Tests that grow together with the code, written in the same context. | Checks written before the code, by a subagent with no context from the agent that implements. Each one must fail first, and a later change to one is detected. |
| The autonomous modes of a runtime such as Claude Code | An agent that keeps working for a long time without you. | A fixed finish line for that long run: checks frozen before the work, and a record of what ran. |
| Skill packs for tests and code review, such as pstack or superpowers | Good habits for how the agent works: test first, review, debug with method. | Nothing about how to write code. Onus only records whether the frozen checks passed, and what they leave unverified. |

Onus works beside all of these and does not replace any of them. Let your runtime drive the work and your skill packs shape how it is done; Onus answers one question, whether the request was met, and shows its evidence. None of the ideas is exclusive to Onus either. You could wire up the same thing with your own scripts and CI; Onus is a small, packaged version of it.

## Quick start

You need a repository on GitHub, `git`, Node 22 and a coding agent. In Claude Code, install the plugin:

```text
/plugin marketplace add daiyanze/Onus
/plugin install onus@onus
```

Then give it one request:

```text
/onus "add a --json flag to the export command"
```

From here the agent works without you. When it finishes, you get a pull request with an evidence file, `evidence/<name>.md`, in its commits. Open that file first: it starts with the result and with what remains unverified. If a criterion cannot be met, the agent is told to stop and write down which one, what is missing and what it tried, and the run ends as blocked.

For other agents, see [Supported agents](#supported-agents). To make a failed verification stop a merge, the repository owner sets up the CI check one time: see [Setup](docs/reference.md#setup).

## How it works

```mermaid
flowchart TD
  R["Your request"] --> C["Define acceptance checks"]
  C --> F["Freeze the checks"]
  F --> I["Implement"]
  I --> V{"Verify"}
  V -- fail --> I
  V -- pass --> E["Deliver with evidence"]
  V -- blocked --> B["Stop and report what blocked the work"]
```

1. **Define.** Before it designs the work, the agent writes one runnable check for each criterion of your request, and a list of what its checks do not cover. The same session writes the checks and the work; what separates them is the order, which the next step fixes. No person is involved unless you choose to read the checks. To see them before the work starts, ask for it: the agent freezes them with `onus lock --confirm`, shows you the list, and waits for your answer. With the skill `lead`, a subagent with no context from the work writes the checks instead; that costs several times more.
2. **Freeze.** Each check must fail before the work, on its own and with an exit code, so a check that already passes is refused. The checks and a hash of each one go into a single commit before any work starts.
3. **Implement.** Your agent does the work with the tools and skills it already has. It is told not to edit a check.
4. **Verify.** A script runs every frozen check and your project's tests, then writes the evidence file. A check that was changed, a test that was deleted or a `skip` that was added fails the run. On the agent's own machine this means a change to a frozen check is detected, not prevented.
5. **Deliver.** The agent opens a pull request with the evidence file in its commits. A pass means that the frozen checks passed. It does not mean that the code is correct.

What actually stops a merge is the CI check. On each pull request, GitHub runs the frozen checks again in a clean copy, from a workflow that the pull request cannot edit. It blocks a merge only when it is a required status check, and the repository owner sets that up one time ([Setup](docs/reference.md#setup)). Without it, Onus reports and does not enforce.

Two extras can keep the loop going without the main agent. The plugin ships an optional Stop hook that, on a branch named `onus/<name>`, keeps a Claude Code session from ending until verification passes. It also stops, once, a turn that `/onus` started and that ends with no lock. And `onus run` is a loop outside the agent that starts your runtime and continues it with whatever did not pass; `onus run` is confirmed on Claude Code by one [trial run](https://github.com/daiyanze/Onus/blob/b238fe2/docs/trial/README.md) (Claude Code 2.1.323), and not yet on Codex.

## What to use it for

Onus fits any request whose result can be checked by running something. The skill `lead` ships a workflow for each of these kinds of work, and the proof differs from one to the next:

| Kind of work | What the evidence shows |
| --- | --- |
| A new feature | Each check failed before the work and passes after it. |
| A bug fix | A check failed with the reported symptom before the fix, and passes now. |
| Judging a pull request or a diff | Each finding is a check that fails on that code. A finding with no failing check is dropped. |
| A project too large for one pull request | One pull request with its own evidence for each part. You merge them. |

Besides `/onus`, three more skills come with the plugin: `lead` is the full method, with an author and a writer in separate contexts; `spec` asks you at most 8 questions before a large project, and `petition` drafts a report when something in Onus itself gets in the way. A project can add workflows of its own. The details are in the [reference](docs/reference.md#workflows).

## Evidence

Every change to Onus is made with Onus, and each one leaves an evidence file in [`evidence/`](https://github.com/daiyanze/Onus/tree/b238fe2/evidence). [VALIDATION.md](https://github.com/daiyanze/Onus/blob/b238fe2/VALIDATION.md) counts them and says how each number is known. On 2026-12-11 the old evidence files, `VALIDATION.md`, the bench and the plans were removed from the tree to keep the repository small; the links here go to commit `b238fe2`, the last that has them. Its part "The core now", written on 2026-12-07 at version 0.17.0, counts:

- 50 evidence files, one for each piece of work, each with the result `pass`. Together, 306 of 306 frozen checks pass.
- 43 of those files list what no check proves, in 262 lines. A pass is never the whole story, and the files say so themselves.
- 26 files name Claude Code as the runtime. The rest do not name one.

The same part is as plain about what has not been shown:

- The trial run of `onus run` with Codex has not been run.
- The first overnight run (the "first night" of the plan) has not been run, so whether Onus removes false "done" is not verified.
- The CI check is not verified in CI by this evidence: the files are written on the agent's machine, and none of them records a CI run.
- Onus is not verified on another repository, another model or another runtime. An agent wrote both the checks and the work of every one of these runs, in this repository only.

The benchmark further down in [VALIDATION.md](https://github.com/daiyanze/Onus/blob/b238fe2/VALIDATION.md) measured an older, larger method that no longer ships. It is the reason Onus is this small, and it says nothing about the current core.

## Supported agents

Onus brings no runtime of its own. It runs inside the agent you have.

| Agent | How to install | Status |
| --- | --- | --- |
| Claude Code | The two `/plugin` commands of [Quick start](#quick-start) | Confirmed: this repository is built this way, and 26 evidence files record it. The loop of `onus run`, with `claude -p --permission-mode acceptEdits --session-id "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null` and `claude -p --permission-mode acceptEdits --resume "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null`, is confirmed by one [trial run](https://github.com/daiyanze/Onus/blob/b238fe2/docs/trial/README.md) (Claude Code 2.1.323, 2026-12-07). |
| Claude (Cowork) | Add `daiyanze/Onus` as a plugin marketplace, or upload `onus.plugin` (build it with `npm run plugin`) | Not confirmed: [VALIDATION.md](https://github.com/daiyanze/Onus/blob/b238fe2/VALIDATION.md) records no run there. |
| Codex | Copy `skills/`, `scripts/` and `hooks/` into your project | Not confirmed on a machine. It rests on the documentation of Codex. The shipped Stop hook is written for the Claude Code plugin, and `onus run` is not confirmed yet. |
| Pi | Copy `skills/`, `scripts/` and `hooks/` into your project | Not confirmed on a machine. It rests on Pi's documentation and source. Pi loads project skills only in a trusted project, and the shipped Stop hook is written for the Claude Code plugin. |

## Limitations

- The checks may not cover the whole request. The evidence file lists what they leave out; that list is the part to read.
- The same session, and so the same model, writes the checks and the code, so a check can share a mistake with the work. The skill `lead` gives the checks a separate context; that keeps the two from sharing notes, and it does not give them different blind spots.
- A pass means that the frozen checks passed, not that the code is correct, secure or free of bugs.
- On the agent's machine, a change to a frozen check is detected, not prevented. Only the CI check, as a required status, stops a merge, and it needs the owner's one-time setup.
- Onus costs extra tokens: the agent writes the checks, and every verification runs the checks and your tests again. The skill `lead` cost 4 to 6 times a plain session in our bench runs.
- Onus does not tell the agent how to write code, and it does not review code by reading it. Use a skill pack for that.
- So far it has been used on this repository only, and `onus run` has had one trial run, on Claude Code only. See [Evidence](#evidence).

## Documentation

- [Reference](docs/reference.md): the commands and their flags, the workflows, the setup of the CI check, the runtimes for `onus run`, the versions, the older method and the sources.
- [VALIDATION.md](https://github.com/daiyanze/Onus/blob/b238fe2/VALIDATION.md): what was tried, what was measured and what was not.
- [`evidence/`](https://github.com/daiyanze/Onus/tree/b238fe2/evidence): the evidence file of every piece of work in this repository.
- [The design](https://github.com/daiyanze/Onus/blob/b238fe2/docs/plans/assurance-layer.md): why the core is built this way, and the research behind each rule.
- [`skills/`](skills): the four skills, as the agent reads them.
