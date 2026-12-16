<div align="center">

<h1>Onus</h1>

<p><strong>Your coding agent says "done". Onus makes it prove it.</strong></p>

<p>
<img alt="version" src="https://img.shields.io/github/package-json/v/daiyanze/Onus?label=version">
<img alt="node" src="https://img.shields.io/badge/node-%E2%89%A522-339933?logo=node.js&logoColor=white">
<img alt="dependencies" src="https://img.shields.io/badge/dependencies-0-brightgreen">
<img alt="license" src="https://img.shields.io/badge/license-MIT-blue">
<img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude%20Code-plugin-D97757">
</p>

<p><a href="#quick-start">Quick start</a> · <a href="#how-it-works">How it works</a> · <a href="#helper-skills">Helper skills</a> · <a href="#commands">Commands</a> · <a href="#the-gate">The gate</a> · <a href="#limits">Limits</a></p>

</div>

Before the agent writes any code, it turns your request into checks that can be run. The checks are **locked in a commit**. Then the agent does the work, and **a script, not a model**, runs the checks and says pass or fail. If the agent edits a locked check, deletes a test or adds a `skip`, the script says **tamper**.

- 🔒 **Locked before the work.** Each check must fail at the lock. A check that passes already proves nothing and is refused.
- 🧾 **A script decides.** `onus verify` gives exit code 0, 1, 2 or 3. No model judges the result.
- 🚨 **Tamper is visible.** Changed checks, deleted tests, new `skip`/`only` marks, work hidden in the plan commit.
- 🪶 **Small.** One core skill, eight helper skills, one Node script, zero dependencies. Optional hooks (Stop, PreToolUse) and an optional GitHub gate.

## See it

A real run. The request: *"add a --json flag to the export command"*.

```text
$ onus lock json-flag --no-tests
locked: 1 checks, lock 8dd1b56e0033. Commit acceptance/json-flag/ alone, before any work.

# ...the agent does the work...

$ onus verify json-flag
## onus verify json-flag: pass
1 of 1 checks pass · head 14f4a69 · plan 0008f38 · lock 8dd1b56e0033
- pass `1-json-flag.mjs`: export --json prints ["a","b"]

# ...the agent "fixes" the check instead of the code...

$ onus verify json-flag
## onus verify json-flag: tamper
- tamper: changed: 1-json-flag.mjs          (exit 2)
```

## Quick start

You need a git repository, Node 22 or later, and Claude Code.

```text
/plugin marketplace add daiyanze/Onus
/plugin install onus@onus
/onus "add a --json flag to the export command"
```

The agent works on the branch `onus/<sprint>` and opens a pull request with the report of `onus verify`.

> [!TIP]
> Want to see the checks before the work starts? Say so. The agent locks with `--confirm`, shows you the list, and waits for your answer.

**Codex, Pi or another agent:** copy `skills/`, `scripts/` and `hooks/` into your project.

### Use it when

- the task is a feature or a bug fix with a result that a script can see
- you will not watch the session and want proof, not a summary
- a pull request must show what was checked before it merges

## How it works

```mermaid
flowchart LR
  R[Request] --> C[Checks<br/>acceptance/&lt;sprint&gt;/]
  C --> L[onus lock<br/>each check fails now]
  L --> P[Plan commit]
  P --> W[Work]
  W --> V{onus verify}
  V -- pass --> PR[Pull request]
  V -- fail --> W
  PR --> G[onus ci<br/>clean copies]
```

1. **Checks.** The agent writes one runnable check for each criterion in `acceptance/<sprint>/`, and the request in `REQUEST.md`. A check passes only with exit 0 and some output. Its first 5 lines can set a folder (`// cwd: lib`), variables (`// env: NAME=value`) and a project test file that it runs (`// test: test/login.test.mjs`).
2. **Lock.** `onus lock` runs each check. It refuses a check that passes now, or that fails for a wrong reason (a timeout, a check that cannot start, exit 0 with no output). It writes the hashes of the checks, the helper files and the named test files to `LOCK.json`. The checks go into one commit before any work: the plan commit.
3. **Work.** The agent does the work. It does not edit a locked check.
4. **Verify.** `onus verify` runs every check and your tests, and prints a short report. Exit codes: `0` pass, `1` fail, `2` tamper, `3` blocked or capped. The agent runs single checks while it works and `onus verify` once at the end.
5. **Gate.** `onus ci --base <ref>` runs each sprint of a pull request in clean copies. Each check must fail at the plan commit and pass at the head, with no tamper.

<details>
<summary><strong>What counts as tamper</strong></summary>

- a check, a helper or a named test file that changed after the lock
- a lock that changed
- a plan commit that holds work, or work before the plan commit (a plan file in `.onus/` is not work)
- a deleted test, or a new `skip`, `only` or `todo`
- a check that already passes at the plan commit
- a changed test that passes before and after the work

A wrong check is voided with `onus void`, with a reason. It is never edited.
</details>

## Helper skills

| Skill | What it does |
| --- | --- |
| `/onus:brief` | Before the task: an interview, one question at a time, that restates each answer and goes wide (the problems it could be, terms, neighbour fields, blind spots) and deep (the expert method, the raw material, the evidence), with one counter question and no limit on questions or rounds. It writes `.onus/<name>.brief.md`; `onus brief --check` refuses it until each line has a source, breadth and depth each have an answer of the person, the evidence is concrete and the person confirmed it. Run `/brief` again on the same name to polish it in more rounds, until you say it is the best. Hands off to `/onus`, `/split` or `/auto`. |
| `checks` | Used by `/onus` at step 2: lists each requirement (also the implied ones) in `COVERAGE.md` as check, test or none, and makes each check fail for the cheapest wrong change. The lock holds the list. |
| `split` | A requirement or issue larger than one sprint: asks the open questions in one message, cuts it into sprints of about 300 lines (with `after` and `parallel`) in `.onus/<epic>.md`, and locks each sprint's checks on `onus/<sprint>`. The person confirms all the lists once. |
| `ship` | After `onus verify` passes: fills the slots of `onus report`, opens the PR (to `sprint/<epic>` or the base), fixes red CI in at most 3 rounds, merges when each required status is green, and posts a one-line result. |
| `auto` | One requirement to merged work with one confirmation: runs `split`, starts one `claude -p` worker for each ready sprint in its worktree (at most 3 at a time), verifies each sprint itself, and ships it with `ship`. |
| `/onus:interrogate` | An independent review of a sprint diff, usually after `onus verify` passes and before the PR: two fresh adversaries try to break it. A finding that a run proves becomes a new locked check. |
| `/onus:blast-radius` | What the change could break outside the diff, with the one safety fact proven by a run. A risk becomes a project test. |
| `/onus:correct` | Mistakes that agents repeat become architecture, types, a lint or a test; each fix is a sprint whose check replays a real past mistake. |

`brief` (from in-your-own-words, reframe and sharpen), `interrogate`, `blast-radius` and `correct` are adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack) (MIT, Lauren Tan); the license is in their folders. You start `brief`, `interrogate`, `blast-radius` and `correct`; the agent does not.

## Commands

| Command | What it does |
| --- | --- |
| `onus lock <sprint> --tests "<cmd>" \| --no-tests [--confirm] [--max-runs <n>] [--max-minutes <n>] [--max-tokens <n>]` | Lock the checks. Each must fail now. `--confirm` prints the list for the person and stops. The caps (default 10 runs, 120 minutes, no token cap) are in the lock: the agent cannot raise them. |
| `onus lock <sprint> --add <file>` | Add one check. It must fail now. |
| `onus lock <sprint> --redo` (with the flags of a first lock) | Before the plan commit: replace the lock with a new one from the current checks and only these flags. It removes the old `CONFIRMED.md`. After the plan commit it is refused. |
| `onus lock <sprint> --confirmed "<words>"` | After `--confirm`: write `CONFIRMED.md` before the plan commit. |
| `onus verify <sprint> [--base <ref>] [--timeout <s>]` | Run the tamper rules, the checks and the tests. `--hook`: the Stop hook. |
| `onus report <sprint> [--check <file> [--body]]` | Print a short report draft for the PR: the script writes the facts (checks, runs, minutes, size of the work), what each check proves and what no check proves; the agent fills each `<...>`. It takes the result of the last passing `onus verify` of the same work and runs no check again. `--check` exits 1 with one line for each fault of shape, length or filler words (praise words, a What changed that names the code, a choice about the process); `--body` then prints the PR body (the report and the `onus verify` report). |
| `onus ci --base <ref> [--setup "<cmd>"] [--require-sprint]` | The gate of a pull request, in clean copies. `--setup` runs in each copy. `--require-sprint`: a pull request that touches no sprint fails. |
| `onus void <sprint> <file> --reason "<text>" [--replace <file>]` | Take a wrong check out of the run. A check that passes needs `--replace`. |
| `onus brief <name>` / `onus brief --check <file>` / `onus brief <name> --prompt` | Write the skeleton `.onus/<name>.brief.md` of the `/brief` interview; on a complete brief, start the next round of the same brief (the last words are kept); `--prompt` prints the task prompt from a complete brief; `--check` exits 1 with one line for each gap: a section missing or empty, a line with no source `(A<n>)` or `[inferred]`, vague or not concrete evidence, a question that is not one question, breadth or depth with no answer of the person, a term with no `→ <what it adds>`, no counter question, no confirmed words. `onus lock` refuses an incomplete `acceptance/<sprint>/BRIEF.md`. |
| `onus risks <sprint> [--base <ref>]` / `onus risks --stale [--last <n>]` | Print the items of `acceptance/RISKS.md` that the work fires, and exit 1 while one has no answer in `acceptance/<sprint>/RISK-ANSWERS.md`. `--base`: take the list of the base. See "Risk list". |
| `onus guard --hook` | The PreToolUse hook: before the plan commit, refuse an edit outside `acceptance/<sprint>/`. |

`verify` and `ci` print markdown, and add it to `$GITHUB_STEP_SUMMARY` when it is set. A locked check that no longer holds for a good reason is retired in `acceptance/RETIRED.md` with one line, `- acceptance/<sprint>/<file>: <reason>` (or `- acceptance/<sprint>/: <reason>` for a whole sprint). `onus ci` does not run it. A work commit with an author date before the plan commit (a cherry-pick) gets the line `late (hint)` in the report; the result does not change.

**Risk list.** `acceptance/RISKS.md` is the project's list of questions that a diff makes necessary. One line each: `- <id> | <path glob or /regex/> | <question> | from: <refs>`. A path glob fires on a changed file of the work; a `/regex/` fires on an added line. Add an item only when the same problem came up in two or more PRs or issues (`from:`) and a diff shows it. On a routine (each month), run `onus risks --stale [--last <n>]`: it lists the items that fired in none of the last n commits of the first-parent history (default 50) and the items with fewer than two refs; remove them, or keep one with a reason. `onus risks <sprint>` prints the items that fire. The agent answers each one in `acceptance/<sprint>/RISK-ANSWERS.md` (not locked): `- <id>: check <file>` (a check added with `onus lock --add`) or `- <id>: none: <why>`. `onus verify` adds one line with the fired and open items; the result does not change. With no `acceptance/RISKS.md`, nothing changes.

**Stop hook.** `hooks/hooks.json` keeps a session on a branch `onus/<sprint>` going until `onus verify` passes, is blocked, or is `capped`: a cap of the lock (runs, minutes from the plan commit, or tokens of the session) is reached, and Onus writes `BLOCKED.md`. It also lets the session stop after two tamper runs in a row, and while a `--confirm` list waits for the person. Its PreToolUse hook (`onus guard --hook`) refuses Edit, Write, MultiEdit and NotebookEdit outside `acceptance/<sprint>/` until the plan commit. It does not see a file that a shell command writes.

## The gate

On the agent's machine, a change to a locked check is detected, not prevented. To stop a merge, add `.github/workflows/onus.yml` on the default branch:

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

GitHub takes this file from the default branch, so a pull request cannot change its own gate. In a public repository, allow `pull_request_target` in the Actions policy. Then add a ruleset with the required status check `onus / verify`. A pull request from a branch `onus/<sprint>` that touches no sprint fails the gate (`--require-sprint`).

## Cost

Onus adds about 1.5 times the cost of the same model with no Onus. The checks and the script decide pass, not the model, so you can do the work with a cheaper model: `claude --model haiku`, then `/onus <request>` (the `auto` workers use Haiku by default). In our L3 runs (onus-test, 14 trials on json-server tasks), Haiku with Onus passed 14 of 14 with no false "done" at $0.05 to $0.06 a trial; Sonnet with no Onus cost $0.20 to $0.23, and Sonnet with Onus $0.33 to $0.35. Limit: plain Haiku also passed these tasks, so they do not yet show that Onus catches a false "done" of Haiku.

## Limits

We say what Onus does not do:

- A pass means that the locked checks passed. It does not mean that the code is correct or secure, and the checks may not cover the whole request.
- The same session writes the checks and the code, so a check can share a mistake with the work. A separate author is possible on request (see the skill). In our bench it cost 4 to 6 times more, with no measured gain.
- The guard hook sees only the edit tools. A shell command that writes a file before the plan commit is not refused, and the `late` hint sees only an early author date.
- We have no measured proof yet that Onus gives better results than a plain prompt.

## License

[MIT](LICENSE)
