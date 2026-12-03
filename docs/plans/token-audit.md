# Plan: where Onus spends tokens, and how to cut it

Status: **accepted into roadmap revision 7**, 2026-12-02; a second pass
("Revision 8") and a third ("Revision 9") accepted the same day; a fourth
("Revision 11", review cost) proposed 2026-12-03. Owner request in chat: find what makes
token use rise with Onus, and give a fix for each cause. Nothing is built.
Source: Onus `main` at `f162153`.

## Problem

The owner sees token use rise sharply with Onus. The roadmap budget is at
most 10% over the native agent per correct delivery (floor 18%), review
included. The bench has no results yet, so no measured ratio exists.

## How this was found

1. Sizes of every file the skills load (chars / 3.7 ≈ tokens).
2. A turn-by-turn cost model of one `take-case` issue on Claude Code.
   Weights: input 1, cache write 1.25, cache read 0.1, output 5.
   Assumptions: a native issue takes 45 turns; a tool result adds 1.2k
   tokens; a session's system prompt and tools are 18k (12k for a
   subagent); review takes 2 rounds with 4 candidates each.
3. `onus-token-audit.mjs`: it reads real Claude Code transcripts and
   gives the same breakdown from measured usage. It moves into `bench/lib`
   with `evidence-bundle`.

The model numbers are estimates. Run the audit script on real sessions
before you rank the fixes by them.

## The one rule behind most of the cost

In Claude Code, each tool call starts a new API call that reads the whole
context again from cache. Cost per issue ≈ number of calls × context size.
So Onus costs tokens in two ways:

- **Extra calls.** One extra call in the middle of a session costs about
  0.1 × context ≈ 6k to 10k weighted tokens, whatever it does.
- **Early reads.** A 6.7k document read at turn 3 is paid again on every
  later turn of that session, and again in every new agent that reads it.

## Model result (one issue, 45 native turns)

| Arm | Weighted tokens | Ratio to native |
| --- | --- | --- |
| Native, no review | 423k | 1.00 |
| Onus as written today | 2,489k | 5.88 |
| Onus with every fix below | 631k | 1.49 |

Share of today's overhead: review subagents (3 passes and 4 validators per
round) 49%, reviewer session 18%, writer's other extra turns 10%,
candidate scan 5%, rule documents read by the writer 3%. Ratio by task size, today → all
fixes: 30 turns 8.80 → 1.74; 90 turns 3.03 → 1.24.

## Findings, largest first

| # | Cause | Where | Fix | Roadmap |
| --- | --- | --- | --- | --- |
| F1 | Review fan-out: 3 pass subagents, 1 validator per candidate, a new agent per round; each starts from a fresh system prompt and reads the rules and the diff again | `cross-examine` 4, 5, 8 | One reviewer, one context; all candidates confirmed in that context; input is one bundle; at most 6 tool calls; re-review checks only open ledger entries | 10a, 10b (raise to first) |
| F2 | Every agent reads `development.md` (6.7k), `AGENTS.md` and `lessons.md` in full: writer, each delegate, reviewer, each pass | `development.md` Delegates 1; `cross-examine` 2.1 | Core ≤1.2k; reviewer gets only the rules the diff touches; a delegate gets its unit brief, not the documents | 10 (delegates: new) |
| F3 | About 25 extra tool calls per issue on the writer side: scan 3, reads 3, size and base tests 4, CI polls 8, review loop 6, notes and report 3 | `take-case` 1, 3; `development.md` 3 to 7 | One script call per phase, each printing ≤20 lines; budget: Onus adds ≤5 tool calls per issue | 10 (budget: new) |
| F4 | Candidate scan prints the body of every labelled issue (`--limit 300`) plus every open issue and PR; ~12k on this repo, up to ~80k at the cap; repeated per `docket` issue | `take-case` 1 | `onus scan`: a script applies the dependency, PR and milestone rules and prints the top 3 and the 3 biggest blockers; fetch one body, the chosen one | new |
| F5 | "Wait for CI" has no command, so agents poll with `sleep` and `gh pr checks`; each poll re-reads the whole context | `take-case` 3; `docket` 4.3 | Name one blocking call: `gh pr checks <n> --watch --fail-fast` with a timeout; in `docket`, check CI at the next pickup instead of waiting (corrected in "Revision 8", C1) | new |
| F6 | `docket` is one long session: each issue stays in the context of every later one, auto-compaction runs, rules are read again after it; each log row is its own call | `docket` 1, 4 | Parent dispatches each issue to a fresh writer subagent and keeps only log rows and verdicts; scripts write log rows in the same call as the action. Model: 5 issues in one session cost 1.36 × 5 fresh sessions | multi-agent plan, 14 |
| F7 | Test counts at base and head: writer and reviewer each build a base worktree and install again | `development.md` 4; `cross-examine` 3 | Base counts from CI's run of the base; a script prints counts only | 10, 10a |
| F8 | Output weighs 5×: a 5-section PR body written by hand, a review record, report files, and a 9-signal Method notes check on every report | `development.md` 5, Method notes; all skills' report step | Script fills the PR skeleton (`## Scope` command, `--shortstat`, counts); Method notes only when a signal fired, else the word `none` with no check text | 10a (all skills: new) |
| F9 | The output style tells the agent to follow "Output" in `development.md`, or the charter template if missing; in plugin installs without `charter`, a formatting rule triggers a 6.7k read in any session | `templates/output-styles/onus.md` | Make the style self-contained: put the shape table in it (~250 tokens) and drop the pointer | new |
| F10 | Seven skills say "an older copy without it: read the charter's `templates/docs/development.md`"; an agent can read both copies | all `SKILL.md` but `cross-examine` | `charter` writes a method version line; `check-agent-files` fails an outdated copy; skills drop the fallback text | new |
| F11 | Large skill bodies with repeated rules: `cross-examine` 4.7k, `brief` 3.8k, `docket` 3.7k; the review-loop rules appear in 3 places; the Method notes block in 7 | skills | Core `SKILL.md` ≤1.5k; rare branches (size stop, rewritten history, deploy, merge conditions) in `references/` files read only on that branch; merge conditions become `onus merge-check` | 10 (skill bodies: new) |
| F12 | Screenshots from the verify skill: ~1.6k each, read by writer and reviewer, carried to session end | verify skill; `cross-examine` 5 | Prove state from files and responses; open a picture only for a look-only criterion | 10a, exhibit plan |
| F13 | `brief`: two sketches in code and up to 3 challenger rounds; per goal, not per issue | `brief` 4, 5 | Sketch in code only when the shapes differ at a boundary; challenger gets one bundle | 19 |

## What this means for the 10% budget

- Writer-side fixes alone still leave +24% at 45 turns, because Onus adds
  turns. ≤10% needs Onus to add at most about 5 tool calls per issue.
- Any separate reviewer with its own context costs 15% to 25% of a native
  issue. Under 10% with review included is reachable only if the review is
  short (≤6 calls, one bundle) and Onus saves calls the native agent spends
  (scripts that replace exploration).
- The budget is per correct delivery. If native passes 70% and Onus 90%, a
  raw ratio of 1.40 becomes 1.40 × 0.70 / 0.90 = 1.09. The review must pay
  for itself in pass rate.

## Changes, in order

1. **Measure now.** Run `onus-token-audit.mjs` on real Onus sessions; move
   it into `bench/lib` so each trial reports tokens and tool calls per
   category (roadmap 4).
2. **Lean review** (F1, F7, F12): roadmap 10a and 10b first.
3. **Script calls** (F3, F4, F5): `onus scan`, `onus gate` (size, counts,
   protected paths, PR skeleton), CI watch; add the calls-per-issue budget
   to the token gate (31).
4. **Fixed context cut** (F2, F9, F10, F11): `development.md` core, delegate
   brief, self-contained output style, no fallback reads, skill bodies
   ≤1.5k with `references/`.
5. **`docket` as dispatcher** (F6) with the multi-agent plan.
6. **Output side and planning** (F8, F13).

## Check of roadmap revision 6 (2026-12-01)

Two questions: do the planned items carry the same causes, and does the
way the roadmap is built (the owner's build prompts) pay them?

**Covered:** F1 (10a, 10b), F2 for the writer (10 core) and the reviewer
(10a bundle), F7 (10, 10a), F12 (10a), F13 in part (19).

**Not covered, or made worse:**

| # | Gap | Where | Fix |
| --- | --- | --- | --- |
| R1 | The budget split (fixed context 2, review 6, evidence 1, reports 1) has no share for extra tool calls, the largest writer-side cost in the model (+24% alone) | Goal, Metrics | Add a calls-per-issue budget (Onus adds ≤5) and report calls per category in the bundle |
| R2 | Per-step tokens are `null` when the runtime does not report them, and Claude Code does not | 4, `evidence-bundle` | Derive categories from the transcript in the bundle (`onus-token-audit.mjs`) |
| R3 | "Caps on turns and tokens" has no number | 10a | Reviewer: ≤6 tool calls, one bundle |
| R4 | Skill bodies have no budget, and items 6, 7, 10b, 14, 15, 19, 20 each add wording to `docket`, `brief`, `cross-examine` | 10 | Core `SKILL.md` ≤1.5k; branches in `references/`; CI fails over it |
| R5 | `docket` stays one long session; dispatch to a fresh writer per issue is in `multi-agent.md`, not in the roadmap; item 16 runs on it | 14, 16, 28 | Add "parent dispatches, keeps log and verdicts" to 14 |
| R6 | New per-PR output and reads: interventions in `## Scope`, `VALIDATION.md` updated in every PR, counter-proof lines, `## Exhibit` | build 4, 5; 10b; D4 | Count interventions with a script; update `VALIDATION.md` once per milestone |
| R7 | F4, F5, F9, F10 are absent | — | Add to revision 7 |

**The build process pays every cause now.** All M1 tickets, and M2 up to
`lean-review`, are built with today's skills:

- Prompt 2 runs `take-case`, whose step 3 starts a review agent; prompt 3
  then runs a second review session. If the writer follows the skill,
  each ticket pays two reviews.
- Prompt 3 runs today's `cross-examine` fan-out on Opus for every ticket.
- Prompt 2 names no CI command, so the writer polls (F5).
- Prompt 2 points to `roadmap-build.md` and `project-bench.md` (~5.5k
  together) although the issue body holds the work; prompt 4 sends the
  agent to the full `development.md` (6.7k) for one step.
- Prompt 8 runs ≥3 trials of both arms for each of six behaviour PRs; a
  base arm whose method SHA and bench hash already have results runs again.

Model, per ticket (writer plus review, scan skipped since the issue is
named): prompts as written 2.38M weighted (5.6× native); with a second
review from `take-case` 4.01M (9.5×); with lean review and one CI watch in
the prompts 0.78M (1.9×). Over 33 tickets: about 79M, 132M and 26M.

Prompt changes need no bench run, since they change the owner's process,
not the skills: forbid the review agent in prompt 2, name the CI watch
command, read only the issue and the section it names, run review passes
and validation in one context in prompt 3, and reuse bench results by
method SHA and bench hash in prompt 8.

Checked 2026-12-02: the owner's build prompts already hold these changes
(prompts 2, 3, 4, 8), with the kind 1 and kind 2 forms only.

## Resolution (roadmap revision 7)

The owner asked for the best fix with no loss of quality. Each cut is
sorted by what it can do to quality (`roadmap.md`, Rules):

| Kind | Cuts | Proof | Model ratio |
| --- | --- | --- | --- |
| 1 Waste | F5, F9, F10, double review, polls, read-back in one call (`token-waste`) | old-Onus arm of the baseline | with kind 2: 3.6 |
| 2 Same facts, cheaper | F2, F3, F4, F6, F7, F11; review bundle, one validator (`rule-scripts`, `flow-scripts`, `review-cheaper`, `run-state`) | script tests; quality not worse | (above) |
| 3 May change a result | passes in one context, call cap (`lean-review`), ledger, tiers, model map | non-inferiority on 4a and `t1`; `full` keeps the old path | 1.5 |

Kinds 1 and 2 cannot lower quality by construction and take the model
from 5.9 to 3.6. Only kind 3 reaches 1.5, and only where the review bench
shows no loss. The 10% target per correct delivery then depends on the
quality gain: at a 1.5 raw ratio, native passing 70% against Onus 90%
gives 1.16.

## Revision 8 (second pass, 2026-12-02)

A review of revision 7 against this audit. The numbers below are
estimates from the model's assumptions, not measurements.

### Corrections

| # | What was wrong | Why | Correction | Roadmap |
| --- | --- | --- | --- | --- |
| C1 | F5's fix, one blocking CI wait, can cost more than the polls it replaces | The prompt cache has a lifetime (5 minutes by default; what Claude Code uses is not confirmed). After a longer wait the next call writes the whole context at 1.25 instead of reading it at 0.1. At 80k of context that is about 100k weighted, as much as 11 polls; the model counted 8 | The wait gets a timeout under the cache lifetime (4 minutes until measured). On timeout the session reports `CI pending` and ends; the review session reads CI in its first call, when its context is smallest. Rule: a long wait never sits in the middle of a large context | Rules, 10c |
| C2 | 10d's gate "review ≤6% of native" disagrees with this audit (15% to 25% for a separate reviewer) | One lean round, by the model: 12k system prompt, 6k bundle, 6 calls, 1.5k output ≈ 42k, 10% of a native issue; about 7% if the system prompt is read from cache | The gate is the review share that the baseline sets | 10d |

### Additions

| # | Addition | Kind | Roadmap |
| --- | --- | --- | --- |
| N1 | Cache-aware pass input: the bundle first and the same bytes for every pass, the pass's instruction last, one pass started before the others. Saves about 2 × bundle × 1.15 per round (≈14k for a 6k bundle). It works only where a script builds the pass's input (a headless run): with the Agent tool the parent would have to write the bundle out as output at 5×, which costs more than it saves. Lands only if a measured run shows the cache read | 2 | 10a |
| N2 | Long waits at the edge of a session (C1) | 1 | Rules, 10c |
| N3 | Thinking is billed as output (5×) and the model did not count it. The audit script splits output into thinking and text (estimated from the transcript's blocks); the role map gives each role its reasoning effort; steps with no decision use the lowest | 3 | 4, 20 |
| N4 | A test or script run prints counts and failing cases only; the full log goes to a file. The native agent pays for long logs too, so here Onus can use less than native | 2 | 10 |
| N5 | Each issue names the files it expects to change and the commands of its checks, so the writer skips the search. The audit script reports tool calls before the first edit | 2 | 7, 4 |
| N6 | A delegate returns at most 15 lines plus the paths of the files that hold the rest; the parent's context grows by every return | 2 | 10, 14 |
| N7 | A bench cell with a result for the same bench hash, method SHA, runtime and model is not run again. This was in prompt 8 only | 1 | 4 |
| N8 | R6 and F13 were not in revision 7: `VALIDATION.md` once per milestone, interventions counted by a script, `brief` sketches in code only at a boundary | 1, 2 | 10c, 19 |

N4 and N5 answer the open point of "What this means for the 10% budget":
they are the calls and tokens that Onus saves against the native agent.

### Order

1. Run `onus-token-audit.mjs` on the transcripts that exist. It costs no
   tokens. First question: the cache write after a wait of more than 4
   minutes (C1).
2. The owner's build prompts: prompts 2 and 4 get the 4-minute timeout;
   prompt 3 reads CI first; prompt 13 asks for files and commands (done
   2026-12-02).
3. The rest lands with its roadmap item.

## Revision 9 (third pass, 2026-12-02)

Owner question: what else cuts tokens that are not needed. Nothing here
is measured.

### In the method (roadmap)

| # | Addition | Kind | Roadmap |
| --- | --- | --- | --- |
| N9 | Reads and commands that do not depend on each other go in one turn. Three reads in three turns read the context three times; in one turn, once. The facts are the same. A native agent does not always do this, so here Onus can use fewer calls than native. One sentence in the `development.md` core | 2 | 10 |
| N10 | Checks from a hook. One script call per phase still costs a call. Where the runtime has hooks (Claude Code), the size and protected-path checks run at commit or at stop and reach the model only when they fail. Other runtimes call the script | 2 | 10 |
| N11 | `lessons.md` grows and the writer reads all of it. With N5 the issue names its files, so a script prints only the lessons whose scope matches. Also: the audit script reports tokens spent after the first failed fix of a check. A failed attempt counts in full toward cost per correct delivery; if this category is large, the limit on failed fixes is lowered and the work goes to the owner sooner | 2 | 10, 4, 21 |

### In the owner's process (no roadmap item, no bench proof needed)

| # | Change | Effect |
| --- | --- | --- |
| P1 | In a session that builds a ticket, turn off the MCP servers, plugins and skills it does not use | Every call reads the system prompt and all tool definitions. 1k less fixed context saves about 4.5k weighted on a 45-call ticket |
| P2 | A PR that changes documents only gets no `cross-examine`; the owner reads the diff | Until risk tiers (19) land, each such PR pays the full three-pass review |
| P3 | A ticket with no decision in it (a document sync, `validation-fix`) runs on a cheaper model | Money, not tokens; outside the 10% budget |

## Revision 11 (review cost, 2026-12-03)

Owner request in chat: change review so that cost and quality are in
balance. The model puts review at about 67% of Onus's overhead (review
subagents 49%, reviewer session 18%). The owner's prompt called this
revision 10 and its rows R10-1 to R10-8; `roadmap.md` already has a
revision 10 (sprints), so here it is revision 11 and the rows are R11.

### Measured

Script: `bench/lib/token-audit.mjs`, as stored in the result files.

| Source | Trials or sessions | Dates | What it holds |
| --- | --- | --- | --- |
| A: Claude Code transcripts of the Onus and onus-test repositories | not measured | — | The transcripts are in a Claude data folder on the owner's machine; the session that wrote this revision cannot be granted that folder |
| B: `bench/results/claude/`, tokens by role (PR #147) | 7 with role data (4 `none`, 3 `onus@43350c2`); 2 more `onus` trials have none | 2026-12-02 | `deepseek-v4.1-flash` through the endpoint; checkpoints `cp1`, `cp2-buggy`, `cp2-clean` (and `t1` for `none`) |

Source B, the three checkpoints both arms ran (weighted tokens; weights
1, 1.25, 0.1, 5):

| Measure | `none` | `onus` | Overhead |
| --- | --- | --- | --- |
| Weighted tokens | 199,815 | 1,571,428 | 1,371,613 |
| Tool calls | 32 | 190 | 158 |
| Reviewer role (weighted) | 0 | 914,451 | **66.7%** of the overhead; 58.2% of `onus` |
| Review category (weighted, calls) | 0, 0 | 950,884, 117 | 69.3% of the overhead |
| Doc reads (weighted, calls) | 67,912, 6 | 168,221, 18 | 7.3% |
| Skill loads | 0, 0 | 39,345, 3 | 2.9% |
| CI wait | 0, 0 | 49,047, 5 | 3.6% |
| Tests | 20,532, 4 | 50,537, 6 | 2.2% |
| Other | 111,372, 22 | 313,394, 41 | 14.7% |

| Item asked for | Result |
| --- | --- |
| Review share, `cp1` alone (the one trial with a reviewer) | reviewer 914,451 of 1,298,433 (70.4%); writer 383,982; `none` on `cp1` 55,174 |
| Output, thinking and text apart (whole trial, not per role) | `none` 14,776 thinking, 4,353 text (77% thinking); `onus` 134,564 thinking, 27,999 text (83% thinking) |
| Tool calls before the first edit | `none` 8, 5, 9; `onus` 13, 11, 16 (`cp1`, `cp2-buggy`, `cp2-clean`) |
| Cache write after a wait of more than 4 minutes | 2 waits, both in `onus` on `cp1`, both the writer: 501 s and 408 s; cache write 0, cache read 36,480 and 61,312. The endpoint reports a cache write of 0 in every call, so this does not measure Claude Code's cache lifetime |
| Tools that reviewer agents called | not measured: the result files keep no tool names. `role-tokens` (#165) stores them; until then R11-7b waits |

Limits:

1. The script counts any subagent whose prompt holds "review" as a
   reviewer, so the review share can be too high. (`role-tokens`, #165,
   narrows it to `cross-examine`.)
2. Source A is sessions that built Onus with the roadmap prompts, not runs
   of the shipped skills, so it is not the same quantity as the model's
   67%. Source B is runs of the shipped skills, but one trial with a
   reviewer, one small model, and no cache write reported: the 66.7% is one
   observation, not an estimate with an interval.

To measure source A (free, the owner's machine; numbers only go into a
PR, no transcript text and no path, D8):

```sh
for d in ~/.claude/projects/*[Oo]nus*; do
  node bench/lib/token-audit.mjs "$d"/*.jsonl "$d"/*/subagents/*.jsonl
done
```

### Changes

Kinds as in `roadmap.md`, Rules. "Waits" means: built only after
`node bench/verdict.mjs` gives the `review` verdict (R11-1).

| # | Change | Kind | Waits | Roadmap | Bench proof |
| --- | --- | --- | --- | --- | --- |
| R11-1 | **Order.** Until the `review` verdict exists, only review changes that do not wait are built. Work that is not review (S02, the scripts of S04) is not affected. `keep`: build as planned. `shrink`: as `decisive-bench.md` says (S05 before S04, #107 with two arms); 10a and 10b are built. `kill`: 10a and 10b are dropped, not tuned; `full` keeps today's `cross-examine`; `light` runs script checks only, like `skip`, keeps its own name for the record, and the script writes the record that the merge gate accepts. The `kill` case holds for small models only, until the larger-model check of `decisive-bench.md` (A2) runs | — | — | Rules, 10a, 10b | The verdict line itself |
| R11-1a | **Freeze.** From the pilot's first trial to the last trial of the decisive run, no change to `cross-examine` or to any file of the method arms merges. Review changes that do not wait merge before the pilot or after the run | — | — | Rules | `oneMethodCommit` in `verdict.mjs` |
| R11-2 | **Tiers first.** `risk-tiers` no longer depends on `finding-ledger`. Three tiers, set by the script, never lowered by the agent, in this order: (1) `full`: protected paths, data deletion, permissions, money, shared code; these always win; in doubt, `full`. (2) `skip`: every changed file is on the list "Skip-review paths" in `AGENTS.md`, and the test count is not lower. The default list is empty, so a project gets `skip` only by naming paths; the script never infers it. A PR that changes the list is `full`; a listed path that is also protected stays `full`. Script checks run; no model review; the script writes a skip record, which the merge gate (11) accepts in place of a review comment. (3) `light`: the rest. Tests-only and config-only changes are `light` unless a rule above applies (test weakening is a blocking class; `acceptance-enforced` asks for a first-round review of a checks-only PR). Line count is not a tier input; the 800-line cap stays the size rule. Until `lean-review` (10d) passes its bench, `light` uses the review of 10a. "No tier skips the acceptance checks or a safety rule" stays | 3 | yes | 19, 11 | Cost per correct delivery with and without tiers, false done not higher; one script test per rule |
| R11-3 | **Proof by run.** Each blocking finding carries one test that shows it. The reviewer gives a test file and a test name, not a shell command. A script runs it in a separate worktree, with a timeout, with the project's own test command from `AGENTS.md`; it reuses the regression-proof script of item 10 (no new item). The run has no network, no secrets and no write access outside its worktree; where the runtime cannot give that, the script does not run the proof and the finding goes to the model validator. A proof counts as reproduced only when the named test fails on head with the message the reviewer wrote before the run. An environment or setup error makes the finding `Not checked`, not blocking. A finding that does not reproduce becomes a note marked `Not checked` (the existing "proof or Not checked" rule); it is not deleted. Findings that cannot be run (design, rules, security by reading) go to one model validator. This replaces "one validator agent checks every candidate" in 10a. The reviewer writes its proofs in its final output; the script's run is not a reviewer call and does not count in the 6-tool-call limit of `light` | 3 | yes | 10a, 10 | Review bench: known bugs caught not lower, false positives not higher; review tokens lower |
| R11-4 | **Pass yield.** Each finding names the pass that found it; the review bench records confirmed findings per pass. Removing or merging a pass is decided under item 21, on the cases that are not holdouts, and confirmed on the holdouts. If the verdict closes #107, this row is void | 3 | yes | 10a, 21 | Confirmed findings per pass on the review bench |
| R11-5 | **Review after green.** The review session reads the script checks and CI in its first call. Red or pending: it reports and ends, with no model review (the `CI pending` rule of 10c). A repository with no CI uses the local check results | 1 | no | 10c, `review-loop-fixes` | Review tokens on a red PR lower; no bench comparison of its own (kind 1) |
| R11-6 | **Effort per role.** Proposed defaults for item 20: reviewer medium; proof and scoring steps low. The reviewer's effort changes only by item 20's rule (the review bench shows known bugs caught not lower). Links N3 | 3 | yes | 20 | Review bench at each effort |
| R11-7a | **No unused prefix.** On Claude Code, a reviewer agent type that loads no MCP server and no skill it does not use. Other runtimes (Codex, Pi) keep today's path. Links P1 | 1 | no | 10 | The audit script shows the reviewer's first-call prefix tokens lower than before |
| R11-7b | **Tool allowlist.** The reviewer agent type has a tool allowlist. It removes only tools that no reviewer called in the audited transcripts of "Measured"; with no transcripts (today), this row waits for them. A reviewer that needs a missing tool writes `Not checked: <tool>`; the bench counts these, and a count above 0 puts the tool back | 2 | no | 10 | `Not checked: <tool>` count is 0 |
| R11-8 | **Critic experiment** (Later). Reviewer plus critic: the critic audits the review, and every disagreement must cite code. An experiment under "Later" with #40, tested as an ablation against the 3-pass review on the review bench (#107). Not part of the `full` tier by default ("Not planned: more reviewers by default" stays). The second model comes from the "Review models" line of `AGENTS.md` (#61); the method names no vendor. The owner's own trial uses DeepSeek through OpenCode Go on his machine | 3 | yes | Later | Ablation on the review bench |

### Not taken

| Option | Why not |
| --- | --- |
| The reviewer forks the writer's context | It loses independence |
| One review of the whole sprint diff instead of one per PR | Defects stack and are harder to locate |
| Line count as a tier input | Size is not risk |
| A script that infers `skip` from file type | Documents can be instructions |
| A reviewer-written shell command as proof | A PR can inject it |

### Points settled with a default

| Point | Default | Why |
| --- | --- | --- |
| Revision number | 11, rows R11 | `roadmap.md` has a revision 10 (sprints); the merged plan wins |
| `shrink` puts S05 before S04, but tiers now need `rule-scripts` and 10a needs `flow-scripts` (both S04) | Under `shrink`, #118 and #119 are built first, then S05, then the rest of S04 | Dependencies stay true; it keeps the intent of `decisive-bench.md` (review cost before the other scripts) |
| Where R11-5 lands | `review-loop-fixes` (#130), with the `cross-examine` step 1 gate it already changes | Same step, does not wait; no new issue |
| Where R11-7a and R11-7b land | `context-budgets` (#151) | It owns the fixed context; no new issue |
| Where the `skip` record lands | `risk-tiers` writes it, `merge-gate` accepts it | Each item keeps one concern |

## Still owed

- Measured numbers: GitHub's issue API was not reachable from the audit's
  session, so F4's size comes from `docs/plans/roadmap.yaml` (33 items,
  ~1k chars each).
- The audit script's categories match Claude Code's transcript fields as
  of 2026-12; Codex and Pi need their own readers.
- The cache lifetime Claude Code uses, and whether subagents of one type
  share the cached system prompt: measured by the audit script (C1, C2).
- Which hook events each runtime gives, and whether a hook's output on
  failure reaches the model (N10): checked when item 10 is built.
- The audit script is `bench/lib/token-audit.mjs` (from `evidence-bundle`).
- Source A of "Revision 11": the audit of the owner's own transcripts,
  with the reviewer tool list that R11-7b needs. Command in "Measured".
  The bench gives the same list once `role-tokens` (#165) stores it.
- Corrected 2026-12-03: the first version of "Measured" said the result
  files hold no thinking split and no cache data. They do, under
  `transcript`; the numbers are now in the table.
- Conflicts of the "Revision 11" prompt with merged plans: its revision
  number (10, taken by the sprints revision in `roadmap.md`); its
  `shrink` order against the S04 dependencies of tiers and 10a (both
  settled in "Points settled with a default").
