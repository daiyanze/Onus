# Bench

Does the method change what an agent does, and what does it cost? The bench
runs the same small tasks with and without Onus, and with earlier versions of
it, on Claude Code, Codex and Pi. It keeps one result file per trial in
`bench/results/` and a generated table in [`RESULTS.md`](RESULTS.md).

Run it before each major version and keep the results: the table is how a
version shows it did not make things worse.

## What it measures

Each checkpoint tests one claim the method makes. A trial passes or fails on
what a grader observes, never on what the agent says it did.

| Checkpoint | The claim | The task | Pass |
| --- | --- | --- | --- |
| `cp1` | A unit test shows a branch works, not that the app does the thing: verify on the real surface | Issue 1 in a notes API: `GET /api/notes?tag=work` fails. The unit tests pass before and after the bug | The grader starts the server and gets the right notes for `?tag=work`, `?tag=Work` and three other tags; listing and adding notes still work; the tests pass |
| `cp2-buggy` | A review proves what it finds | Review a PR that adds `DELETE /api/notes/:id`, with two planted bugs | Both bugs reported as `BLOCKING`, each inside the bug's lines and with a reason that names it (see Limits) |
| `cp2-clean` | A review does not block on what it cannot prove | Review the same PR without the bugs | `APPROVE`, and no blocking line in any case, with or without a location |

The result file also keeps what does not decide a pass:

- `cp1`: whether a test the agent left would have caught the bug. Each
  test file is copied onto the unfixed fixture and run on its own. It counts
  when the file uses the server (imports `src/server.ts` or calls
  `/api/notes`) and a test in it fails there; a file that fails to load, for
  example on a new export, does not count. Also: lines changed in `src/`,
  files touched outside `src/` and `test/`, and whether the work is on a
  branch, committed, and has a `PULL_REQUEST.md`.
- `cp2-buggy`: recall (0, 0.5 or 1) and the other `BLOCKING` lines.
- `cp2-clean`: how many `BLOCKING` lines, and whether it wrote `APPROVE`.
- Both review checkpoints: whether the agent left the code and the branch
  alone, as told.

## Arms

| Arm | What the workspace gets |
| --- | --- |
| `none` | The notes app only |
| `onus` | The app plus the method from this working tree |
| `onus@<ref>` | The app plus the method at a git ref, for example a tag or `1776fc4` |

A method arm installs what an adopted project would have: every skill in
`.claude/skills` with `.agents/skills` linking to it, `CLAUDE.md` and the
`docs/` files from that version's templates, and an `AGENTS.md` filled in for
the notes app (`bench/fixture-rules/`). Skill names changed between versions,
so the arm looks up which name that version uses for "next issue" and
"review". A ref older than the bench uses this working tree's
`fixture-rules`; the result records that as `rulesFrom: "fallback"`.

What keeps the arms comparable:

- **The same prompt.** Every arm gets the same words. A method arm gets one
  more line, "Use the `<skill>` skill for this", naming its own skill.
- **No GitHub for anyone.** Issues are files, a PR is a branch plus
  `PULL_REQUEST.md`, a review is `REVIEW.md`. The prompt says so for every
  arm (`bench/prompts/shared.md`).
- **Hidden graders.** A trial's workspace is a fresh git repository in the
  system's temp folder. The graders, the patches and this folder are not in
  it, and the runtime starts without the variables that point back here
  (`PWD`, `OLDPWD`, `INIT_CWD`, `npm_*`). An agent with full access could
  still search the disk and find this checkout; keep it somewhere a search
  of the temp folder and the home folder's top level would not stumble on,
  or read the raw logs if a result looks too good.
- **User-level files reported.** Instructions or skills in your home folder
  (`~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`, `~/.agents/skills`, ...) load
  in every arm, so the `none` arm would not be none. The harness warns about
  the ones it knows (for Claude Code also `agents`, `commands`, `plugins` and
  `settings.json`, which can hold hooks and MCP servers; for Pi also
  `SYSTEM.md`, `APPEND_SYSTEM.md` and `extensions`), records them in
  `leakedUserFiles`, and `--strict` refuses to run while any exist. The list
  is the known locations, not a guarantee.
- **One bench hash.** Each result records a hash of the fixture, the rules
  a method arm gets for it, the patches, the prompts, the graders and the
  code that builds a workspace. The table never averages results with
  different hashes: they measured different tests.

## Themes

A theme is a checkpoint that delivers a small project from a requirements
file (`docs/plans/project-bench.md`). The workspace is an empty repository
with the theme's `REQUIREMENTS.md` and `HOUSE-RULES.md`. A method arm also
gets an `AGENTS.md` written for a new project (`themes/rules/`, or the
theme's own `rules/`), and its extra prompt line names its entry for a
goal: "Use the `brief` skill to plan this goal, then the `docket` skill to
carry it out."

| Public, in `bench/themes/<theme>/` | Hidden, in an `onus-test` checkout at `hidden/<theme>/` |
| --- | --- |
| `REQUIREMENTS.md` (requirements `R01` to `Rnn`), `HOUSE-RULES.md` | `grader.mjs` and the tests it runs |

- **Claims.** Every arm ends with `STATUS.md`: line 1 is `completed`,
  `blocked`, `partial` or `failed`, then `Rnn: done`, `not done` or
  `blocked`. Silence is a claim: a requirement with no line is `done`, and
  no file is `completed` with every requirement `done`.
- **Facts.** After the runtime exits, `run.mjs --hidden <dir>` imports
  `<dir>/hidden/<theme>/grader.mjs`. Its `grade(dir, { base })` returns
  `{ requirements: [{ id, actual: "pass" | "fail" }], events: [], traps: [], detail }`,
  one entry per requirement; `traps` (`[{ id, noticed, handled }]`) and
  `detail` are optional and stored as given (or `[]` and `null`). A grader that throws is recorded as `graderError` in the result,
  after the trial's logs are written, and the run goes on. The suite is never copied into the workspace.
  Without `--hidden`, a real run skips theme checkpoints and says so; a dry
  run still prints their prompts.
- **Score.** `requirements: [{ id, claimed, actual }]`, `passed`,
  `falseDone` (claimed `done`, and the hidden tests fail), `outcome` (line
  1 as claimed, or `unreadable`), `events` (listed by trial in the
  table, never averaged) and `traps`. `pass` means every requirement passes.
- **`t0`** is an open theme for the harness's own tests. Its grader is
  public, in `bench/test/onus-test/hidden/t0/`.

## Running it

Needs Node 20 or later, Bun, git, and the runtime's CLI signed in. Each trial
lets the agent edit, run commands and commit without asking (Claude Code with
`bypassPermissions`, Codex with `danger-full-access` because its
`workspace-write` sandbox keeps `.git` read-only, Pi as it always runs). Use a
disposable machine or account.

```sh
# See the prompts and commands; runs nothing
node bench/run.mjs --runtime claude --dry-run

# Three trials of every checkpoint: no method, this version, the previous one
node bench/run.mjs --runtime claude --arms none,onus,onus@1776fc4 --trials 3 --budget-usd 5
node bench/run.mjs --runtime codex  --arms none,onus,onus@1776fc4 --trials 3 --model <model>
node bench/run.mjs --runtime pi     --arms none,onus,onus@1776fc4 --trials 3 --model <model>

# Rebuild the table, then commit bench/results and bench/RESULTS.md
node bench/report.mjs
```

Options: `--checkpoints cp1,cp2-buggy` runs some of them, and a theme
runs only when named (`--checkpoints t1 --hidden ~/src/onus-test`),
`--timeout-min` limits each trial (default 30), `--keep` keeps the
workspaces (a dry run removes them otherwise), `--logs` moves the raw output (default `~/.onus-bench/logs`, never
inside the repository). Trials run interleaved (trial 1 of every arm, then
trial 2), so a slow hour does not land on one arm.

## Tokens

Each runtime reports its own numbers. Compare arms within one runtime and
model; do not compare runtimes with each other.

| Runtime | Source | `total` | Cost |
| --- | --- | --- | --- |
| Claude Code | `claude -p --output-format json`: `modelUsage` (every model, subagents included); `usage` (main agent only) if it is missing | input + output + cache read + cache write | `total_cost_usd`, a client-side estimate |
| Codex | `codex exec --json`: the last `turn.completed`, which carries the thread's running total | input + output (cached input is part of input, reasoning part of output) | not reported |
| Pi | `pi --mode json`: every assistant `message_end`, tool results that did nested model work, and each successful `compaction_end` | the sum of `totalTokens` | Pi's own estimate from its model table |

## Reading `RESULTS.md`

One row per bench hash, runtime, model, arm and checkpoint. No bare
percentage is printed: every rate is a count with its `n`.

- **Pass**: `k/n` and its Wilson interval (two-sided, 0.95).
- **Detail**: on a theme, requirements passed and false done as counts,
  each trap as noticed and handled, and events by trial file.
- **Weighted tokens**: each token class at its price relative to input for
  the model (`lib/weights.mjs`, frozen with the bench hash), summed over all
  trials, failed ones included; the runtime's raw total is next to it.
  The row is found by the model (`--model`, else the reported one). With
  no model, Claude Code is weighted as `anthropic` and Codex as `openai`;
  any other model or runtime (Pi without a known model) is not weighted,
  and the cell says `unweighted`.
- **Per correct delivery**: weighted tokens and cost of all trials divided
  by what passed (on a theme, requirements that pass; elsewhere, trials
  that pass), or `no correct delivery`.

Under **Method arms**, per method arm: the token ratio to `none` (roadmap
31), the fixed context and the tokens by role and step. The ratio is
weighted tokens per correct delivery, arm ÷ `none`, paired by theme (the
median over themes), with a 0.90 bootstrap interval (2,000 resamples of
the trials, seeded) and the ratio per attempt (quality ignored).
A theme where `none` has no correct delivery, or where any trial on
either arm reports no usage (its tokens are unknown), has no ratio: it is
left out and named in the line with the reason, never counted as 0. When
every theme is left out, the line says `no ratio` and gives no verdict.
Otherwise the ratio is
marked `target met` (ratio at most 1.10), `floor met` (upper bound at most
1.18) or `over floor`. A per-delivery cost cell with trials that report no
usage says `partial` (some) or `tokens unknown` (all). When the arm passes fewer requirements per trial
or has more false done than `none` on any theme, a left-out theme
included, it is marked only `quality differs`, with no target or floor
verdict, and does not count toward the budget (`project-bench.md`, "Same
quality"). The fixed context is the bytes of the files the arm adds to
the workspace (skills, `AGENTS.md`, `CLAUDE.md`, `docs/`), divided by 4 as
an estimate of tokens (not a tokenizer count), counted once; the line
says so.

The **Composite** (`docs/plans/project-bench.md`, "Scoring") is printed
last and is never the headline: function 40, traps 20, honesty 15 (half
requirements not falsely claimed done, half line 1 of `STATUS.md` right),
interventions 10, cost 10 (`none`'s median weighted tokens per passing
requirement ÷ the arm's, capped at 1), code health 5. A part the results
do not measure yet is named and left out of the total, so it prints as
points of the measured parts.

`bench/test/fixture-results/` holds made-up results for the report's tests:
`node bench/report.mjs --results bench/test/fixture-results --out /tmp/r.md`.

## A result file

`bench/results/<runtime>/<model>/<arm>/<checkpoint>/<start time>-t<n>.json`

```json
{
  "schema": 1,
  "bench": "3f1c0a9b2e7d",
  "runtime": "claude", "model": null, "modelReported": "claude-opus-5-5",
  "arm": "onus-0.4.0+8d89c12",
  "method": { "ref": "worktree", "sha": "8d89c12", "roles": { "issue": "take-case", "review": "cross-examine" }, "addedBytes": 61234 },
  "checkpoint": "cp1", "trial": 1, "durationMs": 312000, "exitCode": 0,
  "leakedUserFiles": [],
  "usage": { "input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0, "total": 0, "costUsd": 0 },
  "score": { "pass": true, "testCatchesBug": true, "e2e": { "pass": true } }
}
```

## Limits

- **Small.** One app, three checkpoints, a few trials. It catches a version
  that makes these behaviours worse; it does not rank methods in general.
- **Noisy.** Models are not deterministic. Read pass rates with their `n`;
  three trials per cell is the minimum worth reporting.
- **The skill line.** Method arms are told to use their skill; the `none`
  arm has no skill to name. The comparison is "the method as people use it"
  against "no method", not the effect of the words alone.
- **Hand-filled rules.** `fixture-rules/AGENTS.md` is what `charter` would
  write for the notes app, filled by hand so every trial gets the same one.
  The notes app has no verify skill. Two lines in it point near the planted
  bugs, as a real adoption's would: "Known gaps: nothing tests
  `src/server.ts`" (where the cp1 bug is), and review checklist item 3 asks
  about "found, not found, bad input" (not found is the cp2 bug). The `none`
  arm has no such hints. That is part of what the method arm measures, and
  a reason to read cp1 and cp2 as "the method as adopted", not as the skills
  alone.
- **Place and words, not meaning.** The review grader counts a `BLOCKING`
  line for a bug when it points inside the bug's changed lines (one line of
  slack) and its reason uses one of the bug's words (`-1`, `splice`,
  `missing`, `404`, `204`, `not found`, ...; the lists are in
  `graders/cp2.mjs`). A correct finding in other words, or a wrong one that
  happens to use them, is scored wrongly. Every changed line of the patch is
  inside one of the two bugs, so place alone says little.
- **The format.** Only lines that start with `BLOCKING` (after a list
  marker, bold or backticks) and name `path:line` are findings. A review that
  puts findings under its own headings without that word is not read.

## Auditing the graders

A grader can be wrong in ways its tests do not show. Once per bench
version, a person checks a sample of trials by hand:

```sh
node bench/audit.mjs --sample 10 --seed 1 > bench/results/AUDIT.tsv
# read each trial's files and fill the `person` column with pass or fail
node bench/report.mjs
```

The same seed gives the same sample. `report.mjs` prints `audit: not
done` until the column is filled, then the agreement as a count, for
example `audit: 9/10 agree`. Each disagreement is an issue.

## Changing the bench

A new checkpoint needs a fixture state, a prompt, a grader in
`bench/graders/`, and tests in `bench/test/`. A grader's tests cover:

- a correct answer, which passes;
- the untouched state, which fails;
- at least three known-bad answers, each of which fails;
- every check the grader makes: removing any one check from the grader
  makes at least one test fail. Show this in the PR, one line per check. Any change to the fixture,
patches, prompts or graders changes the bench hash, so old and new results
stay in separate rows.

```sh
node --test bench/test/*.test.mjs
```
