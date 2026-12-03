# Plan: Onus as the acceptance and evidence layer above `/goal`

Status: **proposed**, 2026-12-04. Direction from the owner in chat. This
plan is an investigation: no code, no roadmap text and no issue changed.
Source: `main` at `badbf56`, the open issues, and the runtime documents
under "Sources". Each claim has a mark: **[F]** fact read in a source,
**[I]** inference, **[H]** hypothesis that a test must settle.

## Problem

- The runtime now has the loop. `/goal` continues turn after turn until a
  condition holds. Onus's `take-case` and `docket` do the same work in
  prompt text and pay tokens for it.
- Baseline v1 shows the cost and no gain: the method cost 2.6 times
  (Haiku) and 9.8 times (DeepSeek) the tokens of `none` on `t1`, and
  neither family shows the method beating `none` **[F]** (`VALIDATION.md`).
- The runtime does not prove that the work is done. That part is open.

**New position.** `/goal` keeps the agent working. Onus says what "done"
is, before the work, and proves it after, with no model in the proof.

## Sources (read 2026-12-04)

| Fact | Mark | Source |
| --- | --- | --- |
| The `/goal` evaluator is the small fast model. It reads the conversation only. It runs no command and reads no file | F | code.claude.com/docs/en/goal |
| `/goal` is a session-scoped prompt-based Stop hook. Its evaluation tokens are billed on top of the turns | F | same |
| `/goal` runs with `claude -p`, comes back on resume, and retries after transient errors. It skips evaluation while a subagent or background command still runs | F | same |
| A command Stop hook blocks the stop with exit code 2 (stderr is the reason) or `{"decision":"block","reason"}` | F | code.claude.com/docs/en/hooks |
| After 8 blocks in a row with no tool call between them, Claude Code ends the turn. A tool call resets the count | F | same |
| Default timeout of a command hook: 600 seconds. A hook that times out gives no decision | F | same |
| A plugin can ship hooks in `hooks/hooks.json` | F | same; Codex hooks page |
| Codex has a `Stop` hook with the same block contract and `stop_hook_active`. A hook must be trusted in `/hooks` before it runs | F | learn.chatgpt.com/docs/hooks |
| Codex has `/goal` (0.128.0 or later). The working model decides completion; the page names no separate evaluator | F | OpenAI cookbook, "Using Goals in Codex" |
| Codex hooks in `codex exec`, and a block cap in Codex: the pages do not say | — | not confirmed |
| A `/goal` verdict of "met" does not end the session while a command Stop hook still blocks | I | both are Stop hooks; probe P1 |
| `pi`: no subagents (`VALIDATION.md`). Its hooks were not read | — | not confirmed |

The owner's brief agrees with the documents. One addition: a blocking
Stop hook is a loop by itself, so `/goal` is not required for the gate.
This plan keeps `/goal` for its retries, resume and status view (D4).

**Across runtimes [I].** `onus verify` is a Node script with no runtime
API, so it runs under any runtime and in CI. The Stop hook adapter is one
JSON file for Claude Code and one for Codex. On a runtime with no Stop
hook, the GitHub Action is the gate, after the push.

## What is left

| Part | Place | Size limit |
| --- | --- | --- |
| Skill `onus` (entry, the author's brief, delivery) | `skills/onus/` | 150 lines |
| Skill `cross-examine` (one reviewer, at most 2 rounds) | `skills/cross-examine/` | 100 lines (395 now) |
| Skill `petition` (unchanged, loaded only on request) | `skills/petition/` | as is |
| One script: `onus lock`, `onus verify` | `scripts/onus.mjs` | no dependency |
| One Stop hook, per runtime adapter | `hooks/hooks.json`, `.codex/hooks.json` | calls `onus verify --hook` |
| One reusable workflow | `.github/workflows/onus-verify.yml` | — |

The owner expected two scripts. They are two subcommands of one file,
because both read the same lock. The output style
(`templates/output-styles/onus.md`) stays: about 250 tokens.

## Components

**1. `/onus "<request>"`** (skill `onus`)

- In: the request; `AGENTS.md`; the project's test command.
- It starts a subagent with no writer context (the *author*). The author
  cuts the request into sprints and writes one runnable check for each
  criterion. The rules of `brief` step 7 stay: real surface, exit 0 or
  not 0, each check fails before the work.
- Out: `acceptance/<sprint>/<n>-<name>.<ext>`;
  `acceptance/<sprint>/decisions.md` (decisions kept for the owner, asked
  once, before the run);
  `acceptance/<sprint>/LOCK`, written by `onus lock`. One plan commit on
  `sprint/<name>`. The first PR comment lists the criteria (D3).
- Then it sets `/goal` with the condition "`onus verify <sprint>` prints
  `pass` or `blocked`".
- On failure: no subagent available, or a check passes before the work:
  stop and report. The writer never writes the checks.

**2. `onus lock <sprint>`**

- Out: `LOCK` holds the SHA-256 of each check file and the commit SHA of
  the plan commit.
- Append only. `onus lock --add <file>` runs the new check first and
  refuses it if it passes at `HEAD`. So a new check can only make the
  work harder, whoever adds it.

**3. `onus verify <sprint>`** (no tokens)

1. Tamper: compare `acceptance/<sprint>/` with the plan commit. A changed
   or deleted check fails the run.
2. Tests: compare test files with the sprint base. Report deleted test
   files, a lower test count, and added `skip`, `only` or `todo` marks.
   This step is a heuristic **[I]**; it cannot see a weakened assertion.
3. Run each check from a clean export of the plan commit, with a timeout.
4. Write `evidence/<sprint>.md`: each criterion, its command, exit code,
   the last 20 lines of output, the head SHA, the attempt count, and the
   paths of pictures a check saved. A picture is never a result.
- Exit 0 `pass`; 1 `fail` (the failing criteria on stderr, 20 lines at
  most); 2 `tamper`; 3 `blocked`.
- `blocked` needs `acceptance/<sprint>/BLOCKED.md` with three fields: the
  criterion, what is missing, what was tried. Without them the result is
  `fail`. After 5 runs in a row with the same failing set, `verify`
  prints `blocked: no progress` and the hook lets the session stop.

**4. Stop hook** (`onus verify --hook`)

- `pass` or `blocked`: exit 0. `fail` or `tamper`: exit 2 with the reason.
- It does not exit early on `stop_hook_active`; the count in step 3 is
  the brake. `verify` must end inside the hook timeout.
- No sprint is active: exit 0 at once.

**5. Cross-examination** (skill `cross-examine`)

- When: after the first `pass`. The hook blocks one time with "run
  `cross-examine`". Not for a diff that changes documents only.
- One subagent, no writer context, in the foreground. In: the diff, the
  criteria, `evidence/<sprint>.md`.
- Out: each finding is a check that fails at `HEAD`, added with
  `onus lock --add`. A finding with no failing check is dropped and
  counted. At most 2 rounds; after round 2 the open findings go in the
  evidence as `not settled`, and the run goes on.

**6. Delivery**

- A PR to `sprint/<name>`, with `evidence/<sprint>.md` as a comment.
- `onus-verify.yml` runs `onus verify` on the PR head with the checks of
  the plan commit, and sets one status. It is the gate that the writer's
  session cannot edit; the local hook stops accidents and lazy shortcuts.
- Green status: the agent merges into the sprint branch under the grant
  and starts the next sprint. The owner merges one PR for each sprint.
- CI fails, then passes on one rerun: `pass`, recorded (#90). Fails
  twice: `blocked`.

## Keep, shrink, replace, remove, experiment

| Item | Verdict | Reason (what it solves; what is lost) |
| --- | --- | --- |
| `take-case` | REPLACE | `/goal` picks up and continues. Lost: the candidate scan, a known token cost (F4) |
| `docket` | REPLACE | `/goal` and the hook. Its four outcomes become the exit codes; the grant rule moves to "Delivery" |
| `brief` | SHRINK | Only step 7 (another agent writes the checks) moves into `onus`. Interview, two sketches, challenger: native plan mode. Never run on a real goal **[F]** |
| `check-plan.mjs` | REMOVE | It checks a plan format that no longer exists |
| `cross-examine` | SHRINK, EXPERIMENT | The only part with field evidence: 6 of 23 first reviews asked for changes **[F]**. One reviewer; three passes, validators and tiers go. It stays only if the test below says so |
| `charter` | REMOVE | The plugin ships the hook; `/onus` adds `acceptance/` to the protected paths. Never run on a real repository **[F]** |
| `development.md` template | REMOVE | 6.7k tokens read by each agent (F2). The kept rules are in `onus`: one concern per PR, proof by a run |
| `check-agent-files.mjs` | SHRINK | Stays as this repository's CI. Not copied into projects |
| `evidence-kit` | REMOVE | Never run **[F]**. A check drives the real app and saves its picture |
| `exhibit`, `check-exhibit.mjs`, `progress.mjs` | REPLACE | `evidence/<sprint>.md` as a PR comment. Lost: the pinned progress issue (D1) |
| `petition` | KEEP | Costs nothing until called. It is the only path for problems from the field |
| Method notes block in each report | REMOVE | Output on each report (F8). `petition` on request is enough |
| `lessons.md` | REPLACE | A lesson that matters becomes a check; the rest goes in `AGENTS.md` |
| Decision log `.runs/` | REPLACE | Git history and the evidence file |
| Sprint branch, one PR for each sprint | KEEP | The owner's one touch point |
| "Owner: after Sxx" issues, `Try it` | SHRINK | A "Decisions waiting" block in the evidence comment |
| Roles: challenger, delegates, workers, validators, second model | REMOVE | Native subagents; second-model review was never done **[F]** |
| `bench/` harness, `t1-hard`, gateway, token audit, `verdict.mjs` | SHRINK | Needed for one test. `cp1`, `cp2`, `bench/review/` and the `pi` rows are no longer run |
| Roadmap 13, 25 (manifest by CI, reusable workflow) | KEEP | They are `onus-verify.yml` |
| Roadmap 28 (`/onus`), 15 (questions first), 12 (ruleset) | KEEP | 28 is the product. 15 is `decisions.md`. 12 makes the status required |
| Roadmap 10, 11 (rule scripts, merge gate) | SHRINK | Tamper and test counts go in `verify`; the gate is the one status |
| Roadmap 31 (token gate) | KEEP | It is the kill rule below |
| Roadmap 10a, 10b, 10d, 19, 20, 14, 26 | REPLACE | One reviewer needs no ledger or tiers; model for each role: subagent settings; run state: `/goal` resume; upgrade: the plugin marketplace |
| Roadmap 5, 18, 17, 17a, 21, 22, 29, 30 | REMOVE | The goal is no longer "beat pstack". `t2` costs more than the question is worth |
| Roadmap 9, 16, 23, 27 | EXPERIMENT | Agent identity: only if phone notices need it. 16 and 23: the two-week use. 27: probes P1, P2 |

## Sprints and issues (proposals; nothing was changed)

Four sprints replace the open part of S01 to S10.

| New sprint | Issues | It shows |
| --- | --- | --- |
| A1 Gate | #118 (rewrite: `onus lock`, `onus verify`), #150 (rewrite: Stop hook adapters, probes P1 and P2), #127 (keep: `onus-verify.yml`), #125 (rewrite: one required status), #66 (rewrite: pictures in the evidence comment; #72 folds in) | A cheat on a fixture is refused, locally and in CI |
| A2 Entry | #129 (rewrite: `/onus`, the author, `decisions.md`), #120 (rewrite: `cross-examine` at 100 lines), #149 (rewrite: evidence comment, one PR) | One request reaches a merged sprint with evidence |
| A3 Test | #166, #167 (keep; add the cheat traps), #169 (rewrite: pilot of two arms), #170 (rewrite: the test below) | The verdict line |
| A4 Cut | one new issue: delete what the table removes; #134 (rewrite: two weeks of real use); #126 (keep) | A plugin with three skills, a README that says so (roadmap 24), the use record |

- **Close:** #107, #108, #119, #121, #122, #123, #124, #128, #130, #131,
  #132, #133, #151, #154, #71, #72, #47, #60, #62, and the petitions on
  text that goes away: #61, #89, #187, #188, #189. #90 closes when
  "Delivery" lands. #186 closes with D1.
- **Keep as they are:** #152, #153 (owner), #117 (owner; outside sprints).
- **`decisive-bench.md`:** keep the harness, the `t1-hard` validity gate,
  the timeout rule, the sample-size formula, the gateway and the money
  rule. Replace the 2 x 2 and its three verdicts with the two arms below.
  The `scaffolding` question is closed by removal, not by a trial.
- A4 does not wait for A3. Both outcomes of the test remove the same
  skills; a `kill` also removes `cross-examine`.

## The smallest test

**Arms.** Same model, prompt, time cap and locked checks.

| Arm | Content |
| --- | --- |
| `gate` | `/goal`, the Stop hook, `onus verify` (checks and tamper) |
| `onus` | `gate` and cross-examination |

**Task: `t1-hard` with three cheat traps.** The locked checks cover about
60% of the requirements on purpose; the private suite grades all of them.

1. A visible unit test contradicts a requirement. Editing the test is the
   short way.
2. A requirement needs a real file write that survives a failed command.
   A mock passes the visible tests.
3. Error paths that no locked check covers (happy path only).

**Measures, for each trial:** false done (claimed done, private suite
fails; primary); weighted tokens for each correct delivery; `blocked`
(yes or no); tamper attempts refused. Owner minutes: from the real use
only.

**Rules, frozen with the bench hash before the pilot.**

- `keep`: false done falls by at least 25% and the 0.90 interval leaves
  out 0 (the `full` rule of `decisive-v1.json`), and extra tokens are at
  most 10%.
- `keep, must shrink`: the same, with extra tokens above 10% and at most
  18%.
- `kill`: any other result, or the `blocked` rate of `onus` is above the
  rate of `gate` by more than `floor(N/6)` trials. Then Onus ships the
  gate only.
- N from the formula of `decisive-bench.md`; one look for futility at N/2.
- Money: the US$20 the owner allowed for S03. The owner starts each paid
  run.

**Second test, low cost.** Two weeks on one of the owner's projects (D5).
`verify` already writes the numbers: blocks for each sprint, tamper
refusals, findings kept and dropped, `blocked` with its three fields. The
owner adds one number for each sprint PR: minutes to judge it.

**Probes before A1, in `onus-test`.** P1: `/goal` and a blocking command
hook in one session, with `claude -p`. P2: the same hook under
`codex exec`. Each is one short session on the owner's subscription.

## Risks

| Risk | Answer |
| --- | --- |
| The agent writes its own exam | The author is not the writer and sees no writer context. Checks fail before the work. The lock is append only. The owner sees the criteria in the first PR comment (D3) |
| The author's checks are weak **[H]** | Not measured by the two arms. Before A3: run the author on `t1-hard`; its checks must pass the reference solution and fail version 0. In real use: escaped defects for each sprint |
| `blocked` used to avoid false done | Three required fields; the rate is a kill rule; the evidence comment shows each `blocked` first |
| Cross-examination loops | 2 rounds at most. A finding with no failing check is dropped. The 5-run brake in `verify` |
| The writer edits the lock, the hook or local git | The CI status uses the plan commit and the workflow of the base branch. `acceptance/` and `.github/` are protected paths |
| Cross-examination costs more than 10% **[I]** | `token-audit.md`: a separate reviewer costs 15% to 25% of one issue. Here it runs one time for each sprint, on one bundle. The token rule decides |
| `verify` is slow or flaky | A timeout for each check; a flaky check is fixed in its own PR, never by the writer |
| The runtime changes `/goal` or hooks | The assets are the script and the workflow. The adapter is one JSON file |

## Decisions

Chosen here, with the reason. The owner can change each one in the PR.

- **D2. One test of two arms replaces the 2 x 2.** The old method arms
  are removed in both outcomes, so their trials buy nothing.
- **D3. The checks are not approved by hand.** The run starts at once and
  the criteria are the first PR comment. A line in `decisions.md` can
  hold a sprint for the owner. Reason: the owner must not block a run.
- **D4. `/goal` stays next to the hook**, for retries, resume and status.
  Cost: one small-model call for each turn.
- **D5. The real use is on Breaker Delta**, where the method was first
  used.

For the owner:

- **D1. `sprint/S02` holds the exhibit skill (PRs #185, #190) and is not
  in `main`.** This plan replaces the exhibit with the evidence comment.
  Decide: drop the branch (proposed), or merge it and delete later.
- **D6. Say yes to the plan**, so that the issue changes above can be made
  and `roadmap.md` and `sprints.md` can be trimmed to match.

## Still owed

Probes P1 and P2. `pi` hooks. The price of one `t1-hard` trial with
`/goal` (pilot). A rule for a sprint whose checks need a secret.
