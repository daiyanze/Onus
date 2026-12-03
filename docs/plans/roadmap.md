# Plan: roadmap to a proven, trusted Onus

Status: **draft, revision 11**, 2026-12-03. Direction agreed by the owner
in chat (2026-11-30); items not yet labelled. Built from two outside
reviews (35-item list; independent audit at `1a3dd52`, v0.4.0), a check of
pstack's README, and review rounds in chat (see "Changes"). How it is
built: `roadmap-build.md`. The order of work, in small sprints:
`sprints.md`. The issues: `roadmap.yaml`. The test design:
`project-bench.md`.

## Goal

Onus beats pstack on its own axis: **delivered work you can trust, with
data**. Same task, same model, similar budget:

1. **Fewer errors, less owner time.** Correct delivery rate not lower than
   pstack; false "done" claims and owner interventions lower.
2. **An evidence chain.** Every claim, in the bench and in a real run, links
   to evidence a stranger can open and replay. Pictures and video help
   people see; they do not prove (`visible-progress.md`, section 4).
3. **Less cost per correct delivery.** Tokens for all trials, failed ones
   included, divided by deliveries that pass independent acceptance.

**Token budget** (owner, 2026-11-30). Same tasks, same model, independent
review included: Onus uses **at most 10% more tokens** per correct
delivery than the native agent (target). **At most 18% more** is the
floor. Both hold only at the same quality: requirements passed not lower,
false done not higher. Tokens are price-weighted (cache read and cache
write counted at their price relative to input); the raw total is printed
next to it. The share of each part (fixed context, extra tool calls,
review, evidence, reports) is set from the baseline's per-category
numbers (item 4), not guessed. Until then, two design limits: Onus adds
at most 5 tool calls per issue to the writer, and a `light` review uses
at most 6 tool calls. In Claude Code each tool call reads the whole
context again, so calls cost as much as text (`token-audit.md`).

**Mixed-model cost** (owner, 2026-12-01). A second, separate measure:
money per correct delivery when each role uses the model the role map
gives (item 20), against the native agent on the strongest model alone,
at the same quality. Changing models changes price, not the token count,
so it does not count toward the token budget. No target until the
baseline (item 4) gives one.

Raw results are public. pstack's README states no measured results; it
does ship verification skills and a decision log, so the difference Onus
claims is independent acceptance plus public data, not "has evidence".

Onus does not chase pstack's breadth (23 playbooks, about 40 skills).

**Where the edge comes from:** pstack holds its rules in prompts. Onus
turns each rule that matters into a check that can fail.

## Rules for the whole roadmap

- No new skill until M1 and M2 close. The added items below change
  existing skills and scripts; none is a new skill. One exception: the
  exhibit skill (`sprints.md`, S02).
- An issue the agent can finish alone has `owner:agent-ok`. The owner's
  part of an issue comes after the agent's work and blocks no agent
  issue (`sprints.md`).
- An issue closed with verification moved out gets the label
  `deferred-verification`. Close rate is not done rate.
- Every number in README comes from `bench/results/`, with its trial count
  and interval. No bare percentage.
- **Results are published whether Onus wins or loses.** Metrics and the
  win/lose rule are written down before each comparison runs.
- The bench has a version. Results compare only inside one version.
- **A rule that shows no measured gain is deleted.**
- **Over the token floor, cost comes first.** While the bench shows more
  than 18%, no new feature merges; the most expensive step whose removal
  does not lower quality is cut or made cheaper.
- **Work a script can do is not left to the model.**
- **A long wait never sits in the middle of a large context.** A wait
  longer than the prompt cache's lifetime makes the next call write the
  whole context again (1.25) instead of reading it (0.1). A wait belongs
  at the start of a session, at its end, or in the next session.
- **A token cut never lowers quality.** Each cut is one of three kinds,
  and its kind sets its proof:
  1. **Waste:** a call or a read whose content the agent does not use, or
     gets again elsewhere (polling, a second review of one head, a second
     copy of a document). No bench comparison of its own; the old-Onus arm
     of the next bench run shows it.
  2. **Same information, cheaper form:** a script, a bundle or a fresh
     session gives the agent the same facts. Proof: the script's tests,
     and requirements passed and false done not worse on the next run.
  3. **May change a result:** fewer or cheaper agents, a smaller scope.
     Lands only when the review bench (4a) and `t1` show it is not worse:
     no known bug that the old review caught in both runs is missed in
     both runs, false positives not higher, false done not higher. The
     `full` tier keeps the old path. A cut that fails is reverted.
- **Review changes wait for the review verdict.** Until
  `node bench/verdict.mjs` gives the `review` verdict, only review
  changes marked "does not wait" in `token-audit.md`, "Revision 11", are
  built. `keep`: as planned. `shrink`: as `decisive-bench.md` says.
  `kill`: 10a and 10b are dropped, `full` keeps today's `cross-examine`,
  `light` runs script checks only (small models only, until A2 runs).
  From the pilot's first trial to the decisive run's last, no change to
  `cross-examine` or to a method arm's files merges.
- Until M2 closes, only issues of `roadmap.yaml` carry `owner:agent-ok`.

## Priority

- **P0** — without it, the claim "beats pstack" cannot be made or checked.
- **P1** — a main lever on one of the three goals.
- **P2** — do only if time remains, or when data asks for it.

Rows in each table are in the order of work, unless a line under the
table says otherwise. When a month runs out, P2 rows move to the next
milestone first, then P1 rows from the bottom up. P0 rows do not move; the
milestone slips.

The ten that decide the result, in order:

1. Graders that can be trusted (1, 2), a theme that can tell arms
   apart (3), and a review bench on real pull requests (4a).
2. First baseline with an evidence bundle per trial (4).
3. Acceptance written before the work, out of the writer's reach (7).
4. Agent identity (9).
5. Rules as scripts (10), then the merge gate (11, 12).
6. Evidence manifest made by CI (13).
7. Unattended runs with refusals triggered on purpose (16, on theme 17).
8. pstack arm under a fairness protocol (18).
9. Token budget: waste removed first (10c), fixed context cut (10),
   risk tiers with a `skip` tier (19), review at full strength but
   cheaper (10a), lean review where data allows (10d), finding ledger
   (10b), model per role (20), checked by the token gate (31). Review
   items that are kind 3 wait for the `review` verdict of
   `decisive-bench.md` (revision 11).
10. README with results, a public demo repository and a recording (24).

## M1 — Prove it works (December)

| # | Pri | Change | Done when | Refs |
| --- | --- | --- | --- | --- |
| 1 | P0 | Fix the cp2 grader | Empty review, "did not review", request changes, lower-case or unplaced `blocking` all fail; one test each | `bench/graders/cp2.mjs` |
| 2 | P0 | Grader rule | Every grader has tests where a known-bad output fails; acceptance tests are not in the trial's workspace; a hand-checked sample per bench version, with the agreement reported as a count | `bench/graders/` |
| 3 | P0 | Theme `t1` with traps | A ledger tool built from a requirements file; every arm writes a status line per requirement; hidden tests decide; five traps; the `none` arm must fail some of it, or it is too easy | `project-bench.md` |
| 4 | P0 | First baseline (bench v1) | Native / Onus / old Onus × 2 model families × ≥3 runs each; per trial an evidence bundle (transcript, diff, grader output, tokens and tool calls per role (writer, reviewer, each subagent) and per category, read from the transcript by a script when the runtime does not report them, cost, model version, command to replay); the script also gives: output split into thinking and text, tool calls before the first edit, tokens spent after the first failed fix of a check, and the cache write of each call that follows a wait of more than 4 minutes (this measures the cache lifetime); a cell that already has a result for the same bench hash, method SHA, runtime and model is not run again; `RESULTS.md` generated with trial counts and intervals | #36; `token-audit.md` N3, N5, N7, N11 |
| 4a | P0 | Review bench | Real merged pull requests of open-source projects that later needed a fix (known bugs) and controls with none; a holdout set chosen after the rules are frozen; reviews graded blind against the maintainers' fixes; arms: the runtime's own review, `verified-code-review` at a pinned commit, `cross-examine`; per arm: bugs caught (recall), false positives, noise, tokens; ≥2 runs per PR; `cross-examine` runs on a repository with no Onus (diff, commit or PR as input), which is also how outside users try it first | `jish0desarkar/agent-skills` `examples/review-eval` |
| 5 | P1 | pstack check | pstack at a pinned commit, through its own entry, one trial of `cp1` and `t1` in Claude Code, not published; output: what a fair arm needs and where Onus loses | — |
| 6 | P0 | Four outcomes in `docket` | `completed` / `blocked` / `partial` / `failed`; `completed` not allowed while a required acceptance check is open | `docket` 2, 4, 6 |
| 7 | P0 | Acceptance before the work | `brief` has an agent other than the writer turn each acceptance criterion into a check that runs; the checks live on a protected path; a writer's PR that changes them is blocking in `cross-examine` (and refused by the gate from item 11); `completed` means these checks pass; each issue `brief` writes names the files it expects to change and the commands of its checks, so the writer does not search for them; bench re-run shows the change in false done against item 4, and tool calls before the first edit against the native arm | `brief` 7, `cross-examine` 4, 6; `token-audit.md` N5 |
| 10c | P0 | Remove token waste (kind 1) | CI wait: one blocking call, `gh pr checks <n> --watch --fail-fast`, with a timeout shorter than the cache lifetime (4 minutes until item 4 measures it); on timeout the session reports `CI pending` and ends, and the next session (the review bundle, or the next pickup) reads the result; no polling; `docket` does not wait for CI and checks it at the next pickup; `take-case` starts no review agent when the owner runs review in another session, and never a second review of one head; decision-log rows written in the call that does the action; the output style holds its own rules and points to no file; skills drop the "older copy: read the charter's template" fallback, and `check-agent-files` fails an outdated `development.md` by a method version line; base test counts from CI's run of the base when it exists; a review is posted and read back in one call; `VALIDATION.md` is updated once per milestone, not in every PR; owner interventions are counted by a script, not written by the agent (built with item 15); the review session reads the script checks and CI in its first call, and on red or pending reports and ends with no model review (revision 11; built in `review-loop-fixes`, since `token-waste` is closed); bench: tool calls per issue lower than `onus@<base>`, requirements passed and false done not worse | `token-audit.md` F5, F9, F10; R1, R6; N2 |
| 8 | P2 | Fix `VALIDATION.md` | Petitions table counts #61, #62, #89, #90; branch-rule text matches the live ruleset; #35, #40 marked `deferred-verification`; each line of #47 has a place | #47 |

Items 1 to 3 merge before item 4 runs. Item 10c merges before the smoke
run, so the baseline's old-Onus arm measures it with no extra trials. Item 4a needs item 2 only and can
run beside item 4. Items 6 and 7 land after item 4,
so the baseline measures their effect.

Before any of this: the audit script runs on the Claude Code transcripts
the owner already has. It costs no tokens, and it replaces the model's
estimates (cache lifetime first) with measured numbers.

## M2 — Prove it runs alone (January)

| # | Pri | Change | Done when | Refs |
| --- | --- | --- | --- | --- |
| 9 | P0 | Agent identity | The agent has its own GitHub account or App; `merged_by` and review author tell the agent from the owner | #40, `visible-progress.md` 1 |
| 10 | P0 | Rules as scripts | Size count, test-count comparison at base and head, protected-path check, token count and regression proof (in a separate worktree, a bug fix's new test fails at base and passes at head, and the failure is the asserted one, not a setup error) are scripts with tests; skill text names the script and drops the prose it replaces; also the candidate pick of `take-case` (top 3 and the blockers, one issue body fetched), the review bundle (diff, the rules it touches, CI result, manifest) and the PR body skeleton; a test or script run prints counts and the failing cases only, and writes the full log to a file; where the runtime has hooks, the size and protected-path checks run from a hook at commit or at stop and reach the model only when they fail (no call when they pass); other runtimes call the script; a script prints the lessons whose scope matches the files the issue names, and the writer reads those, not the whole `lessons.md`; `development.md` split: a core of ≤1,200 tokens read every task, other sections read at the step that needs them; the core tells the agent to send reads and commands that do not depend on each other in one turn; each `SKILL.md` core ≤1,500 tokens, rare branches in `references/` read only on that branch; a delegate gets its unit's brief and the rules it touches, not the whole documents, and returns at most 15 lines plus the paths of the files that hold the rest; all skill descriptions ≤300 tokens together; on Claude Code, a reviewer agent type that loads no MCP server or skill it does not use, with a tool allowlist cut only to tools that audited reviewers called (a missing tool shows as `Not checked: <tool>`, and a count above 0 puts it back); CI fails over these budgets; bench: tool calls per issue lower than `onus@<base>`, quality not worse | `review-gates.md` Still owed; `token-audit.md` N4, N6, N9, N10, N11 |
| 10a | P0 | Review at full strength, cheaper (kind 2) | Same three independent passes and proof rules; each pass and the reviewer read one bundle file built by the script of item 10, not the repository's documents; where a script builds a pass's input (a headless run), the bundle comes first and is the same bytes for every pass, the pass's own instruction comes last, and one pass starts before the others, so the others read the bundle from cache; this part lands only if a measured run shows the cache read; each blocking finding carries a test file and a test name, which the regression-proof script of item 10 runs in a separate worktree (timeout, no network, no secrets, no writes outside it; with no such sandbox the finding goes to the validator); reproduced only when the test fails on head with the message the reviewer wrote before the run; a setup error or no reproduction makes it `Not checked`; one model validator checks only the findings that cannot be run; each finding names the pass that found it; test counts from CI; pictures opened only for a criterion judged by sight; Method notes only when a log row or a check raised a signal; waits for the `review` verdict, dropped on `kill`; bench: review tokens lower than `onus@<base>`, recall on 4a not lower | `cross-examine` 2–5, `development.md` 6; `token-audit.md` N1, R11-3, R11-4 |
| 10d | P0 | Lean review where data allows (kind 3) | `light` tier: one reviewer, the three passes in one context, ≤6 tool calls (the proof script's runs do not count); until it passes its bench, `light` uses 10a; `full` tier keeps 10a; merges only by the kind 3 rule; bench: review tokens per correct delivery at or under the review share that the baseline (item 4) sets; the model's estimate for one lean round is 7% to 10% of a native issue, so the earlier 6% is not kept as a gate | `cross-examine` 4, 5; `token-audit.md` Revision 8 |
| 10b | P1 | Finding ledger and targeted re-review | Each finding keeps one ID across rounds, in the review comment; a finding the writer declines has a one-line counter-proof; a re-review checks only open ledger entries and the new commits; a confirmed finding makes the reviewer check every analogous site once (fix the class, not the instance); a real blocker never passes because a round limit is hit, it goes to the owner as now; built after 10d; waits for the `review` verdict, dropped on `kill`; bench: rounds and review tokens per PR lower, recall on item 4a not lower | `cross-examine` 7, 8; `ignaval/skills` `review-loop` |
| 19 | P0 | Risk tiers | A script sorts each PR from its diff and `AGENTS.md` into `full`, `skip` or `light`, in that order: `full` always wins; `skip` only when every changed file is on the "Skip-review paths" list of `AGENTS.md` (empty by default, never inferred) and the test count is not lower, with script checks and a skip record in place of a model review; a PR that changes the list is `full`; tests-only and config-only changes are `light`; line count is not an input (the 800-line cap stays the size rule); depends on item 10, not on 10b; the tier sets five things: planning depth, verification scope, review strength (item 10a or full), whether a second model reviews, and whether the owner confirms; planning depth includes: `brief` sketches in code only when the candidate shapes differ at a boundary, and its challenger reads one bundle; `full` for protected paths, data deletion, permissions, money, shared code; in doubt, the higher tier; the agent never picks or lowers its tier; no tier skips the acceptance checks (item 7) or a safety rule; bench shows cost per correct delivery with and without tiers, and no rise in false done | `development.md` 3, `cross-examine` 1, `take-case`, `brief`; `token-audit.md` F13 |
| 20 | P0 | Model per role | `charter` writes a role → model map (planning, writing, search, review, check of candidates, reports); the map also gives each role its reasoning effort, since thinking is billed as output; steps with no decision in them (fill the PR skeleton, write a log row) use the lowest effort; proposed defaults: reviewer medium, proof and scoring steps low; the tier and the map pick the model and the effort, the agent does not; a role that fails the same task twice moves up one model; the reviewer moves to a cheaper model or a lower effort only if item 4a shows its recall not lower; bench shows mixed-model cost per correct delivery against the native agent on the strongest model alone, with false done not higher | `ehnruiz/claude-skills` `supervisor`; `token-audit.md` N3 |
| 11 | P0 | Merge gate in code | One required status refuses a merge on: no review (a skip record of item 19, or the script record of `light` after a `kill` verdict, stands in for it), review SHA not head, verdict not approve, CI red, protected path changed, over 800 lines without a grant, an acceptance check changed with other files; each refusal triggered on purpose once on `onus-test` | `review-gates.md` Still owed |
| 12 | P0 | Onus main ruleset | Required status checks on; gate from item 11 required | — |
| 13 | P0 | Evidence manifest, made by CI | CI runs the acceptance checks of item 7, taken from the base branch, on the PR's head, and writes the manifest: criterion, command, exit code, commit SHA; a red manifest means not ready; pictures and video attach to a manifest entry and never stand alone; the reviewer reads the manifest before the diff | `evidence-kit`, `cross-examine` 3, `visible-progress.md` 4 |
| 14 | P1 | Run state and limits | State comes from GitHub and git; the decision log is only an index for resume; each break is drilled once and resumes without duplicate work: during writing, worker exit, after the PR opens, during CI, review posted but not logged, merged but not logged, session restart, expired permission, issue claimed and released; caps on time, tokens and PR count; safe pause; the run's parent starts a fresh writer subagent for each issue and keeps only log rows, PR numbers and verdicts, so no issue's work stays in the context of the next; a writer subagent's return follows the 15-line limit of item 10 | `docket` 1, 4; `multi-agent.md` |
| 15 | P1 | Questions first, in one batch | `brief` asks every owner decision it can foresee before the run starts; during a run, new ones collect under "Decisions waiting" and are given together; interventions per delivered goal are counted before and after, by a script | `brief`, `docket` 5, 6 |
| 15a | P1 | Petitions that stall or clutter a run | #89, #90 and #61 settled as each petition proposes, with a dry run before and after | #89, #90, #61 |
| 16 | P0 | Unattended runs | On theme `t2-new` in a public repository, then Breaker Delta: ≥1 forced stop, CI failure and review failure each; unauthorized merges = 0, counted by `merged_by`, with at least one attempted and refused | — |
| 17 | P0 | Theme `t2`, the pet-shop store | Requirements and public contract; private suite (API and page tests), scripted owner, one repository per trial; the suite's hash committed before any trial; a from-scratch mode and a seeded-repository mode | `project-bench.md`, #62 |
| 17a | P1 | Repeated mistakes | A `t2` run of several issues in sequence where the same trap kind comes back; repeated mistake rate: later issues that repeat a mistake an earlier issue of the run made and the method recorded (lesson or check); arms `none` and `onus` | `development.md` Lessons |

Order: 9 → 10 → 19 → 10a → 10d → 10b → 20 → 11 → 12 → 13 → 17 → 17a → 16. Items 14, 15 and 15a fit beside
them.

## M3 — Beat pstack on evidence (February; may run into March)

| # | Pri | Change | Done when | Refs |
| --- | --- | --- | --- | --- |
| 18 | P0 | pstack arm in bench | Fairness protocol written first: pinned commit, pstack's own entry (`/poteto-mode`, autopilot), at least one arm in Cursor, config public; same themes and models; results published next to Onus | — |
| 21 | P1 | Rules kept or deleted by data | Every written rule in the skills is listed with the bench case that tests it; scope limit on re-reviews and "proof or Not checked" measured first; a review pass is removed or merged by its confirmed findings on the review bench's cases that are not holdouts, and confirmed on the holdouts (void if #107 is closed); under "cost comes first", the step to cut is the costliest category whose removal the bench shows does not lower quality; if tokens after the first failed fix are a large category, the limit on failed fixes of one check is lowered and the work goes to the owner sooner; a rule with no gain is deleted; #62 conflict settled; #60 judged here | `cross-examine` 5, 8; `token-audit.md` N11 |
| 22 | P2 | Feasibility check before work | `take-case` spends a small, capped budget to decide whether the issue can be done and what is missing, and returns `blocked` early; built only if item 5 or bench v1 shows tokens lost on work that ends `blocked` | `take-case`, `docket` 4 |
| 23 | P2 | Escaped defects feed lessons | A revert or a fix PR within 14 days of a merge opens a lesson candidate through `petition`'s local draft; the owner still submits | `petition`, `development.md` Lessons |
| 31 | P0 | Token gate | Bench prints, per theme and model, the paired ratio Onus ÷ native of price-weighted tokens per correct delivery, with its 90% interval, and the per-attempt ratio; target met when the estimate is ≤1.10, floor met when the interval's upper bound is ≤1.18, both with quality not worse; README states the ratio; over the floor, the rule "cost comes first" applies | `bench/report.mjs` |
| 24 | P0 | README leads with results | First screen shows bench numbers; the public `t2-new` repository holds real issue → PR → review → merge records with their manifests; one scripted recording (VHS or Playwright) of an unattended run | `VALIDATION.md` |

## M4 — Ready for outside users (after M3)

| # | Pri | Change | Done when |
| --- | --- | --- | --- |
| 25 | P1 | Gate as one reusable GitHub workflow | An adopting project adds one file and gets the merge gate and the manifest; tested on the demo repository |
| 26 | P1 | Release and upgrade | Tagged releases; installed projects can preview and apply an update without losing local edits |
| 27 | P1 | Runtime install check | Claude Code, Codex, Pi, `npx skills add` each install and call a skill on a real machine |
| 28 | P1 | One entry, `/onus` | One goal goes through confirm, plan and run; risky steps still need a grant |
| 29 | P1 | 10-minute demo repo | A new user reaches a first reviewed, merged PR in about 10 minutes |
| 30 | P2 | Run every skill for real | `charter`, `brief`, `evidence-kit`, `petition` (with its local trial step) used on a real target; closes the rest of #47 |

## Later — only with data or user demand

Lessons replay (each lesson with a Check replays its old mistake); a
second vendor model as reviewer, as a measured experiment (#40), with
the critic experiment: a critic audits the review, every disagreement
cites code, tested as an ablation against the 3-pass review on the
review bench, the model from "Review models" (`token-audit.md` R11-8); task-type
routing (when bench shows a loss on one type); accepted outputs of the
`exhibit` (#75, closed until then); pictures recorded by an acceptance
check (#72); the owner's track record (#76, after item 9); parallel workers
and issue lock (#43–#45); `/arena`-style multiple attempts (when gain
beats token cost); theme `t3`, a jump game (design only); a Superpowers
arm (after the pstack arm, if a reader asks for it); lesson calibration
(a script lists lessons with no Check, lessons that name paths that no
longer exist, and lessons whose check has not fired in a long time, as
candidates to retire; after item 23).

## Not planned

- Skill count as a goal, or copying pstack's feature list.
- More review rounds or more reviewers by default.
- A full agent runtime or a web dashboard.
- Platforms other than GitHub (README states the scope).
- A second mechanism for demos: a demo is an acceptance check (#73 and
  #74 are closed as replaced).

## Metrics (tracked from M1)

- False done: requirements claimed done whose hidden tests fail, as a
  count.
- Requirements passed vs the native agent, and vs pstack from M3.
- **Cost per correct delivery:** tokens and money for all trials ÷
  what passes independent acceptance.
- **Fixed context cost:** tokens the skills load before any work; a budget
  checked in CI.
- **Tool calls per issue,** by category (writer and reviewer), against
  the native arm. **Tool calls before the first edit** are one category:
  the place where Onus can use fewer calls than the native agent.
- **Output tokens, thinking and text apart,** per role.
- **Tokens after the first failed fix** of a check: what retry loops cost.
- **Token ratio vs native:** price-weighted tokens per correct delivery,
  Onus ÷ native, paired by task; target ≤1.10, floor ≤1.18. Per role and
  per step, so the share of each part of the budget is seen.
- Unauthorized merges (must stay 0), with the count of refused attempts.
- **Owner interventions per delivered goal:** messages, decisions and manual
  fixes, as counts. Runs with zero intervention are reported apart.
- **Escaped defects:** reverts and fix PRs within 14 days of a merge.
- **Review recall and precision** (item 4a): known bugs caught, false
  positives and noise, per arm, as counts.
- **Repeated mistake rate** (item 17a): mistakes repeated after the method
  recorded them, as a count.
- **Mixed-model cost:** money per correct delivery with the role map,
  against the native agent on the strongest model alone.

## Sample size (why ≥3 runs is a floor, not a result)

At 80% power, telling a 10% false-done rate from 30% needs about 60
observations per arm; 10% from 20% needs about 200. Counting per
requirement gives more observations per trial, but those of one trial are
not independent. README claims only what the interval supports.

The token ratio has the same limit: one agent's tokens on one task vary
from run to run by more than 10%. Pair the arms by task and model, report
the median ratio with its interval, and add trials until the interval can
tell 1.10 from 1.18.

## Changes

### Revision 11 (review cost)

Owner agreed in chat, 2026-12-03: review is about two thirds of Onus's
overhead (model 67%; one measured trial 66.7%). Details and numbers in
`token-audit.md`, "Revision 11".

| # | Added or changed | Where |
| --- | --- | --- |
| 1 | Review changes wait for the `review` verdict; what `keep`, `shrink` and `kill` each build | Rules, 10a, 10b |
| 2 | Freeze on `cross-examine` and method files from the pilot to the decisive run | Rules, `decisive-bench.md` |
| 3 | Three tiers (`full`, `skip`, `light`); "Skip-review paths" list; tiers before 10a and no longer after 10b | 19, 11, order |
| 4 | Proof by run replaces "one validator for every candidate"; each finding names its pass | 10a, 10, 21 |
| 5 | Review reads CI first and ends on red or pending | 10c (`review-loop-fixes`) |
| 6 | Effort defaults per role | 20 |
| 7 | Reviewer agent type with no unused prefix and a tool allowlist | 10 (`context-budgets`) |
| 8 | Critic experiment | Later |

Not taken: the reviewer forks the writer's context; one review per
sprint diff; line count as a tier input; `skip` inferred from file
type; a reviewer-written shell command as proof (`token-audit.md`).

### Revision 10 (sprints)

Owner's direction in chat, 2026-12-03: the owner must not be the
bottleneck. Details in `sprints.md`.

| # | Added or changed | Where |
| --- | --- | --- |
| 1 | M1's open work and M2 cut into ten sprints, each ending with an exhibit and optional tests | `sprints.md` |
| 2 | The owner's part of each issue moved to one owner issue for each sprint; no agent issue waits for it | Rules, `roadmap.yaml` |
| 3 | Sprint branch: the agent merges into it under a grant, the owner merges one PR for each sprint (new) | `sprint-branch` |
| 4 | The `exhibit` skill moved from Later to S02; `Try it` section and sprint end (new) | Rules, Later, `sprint-close` |
| 5 | Item 10 split in three issues | `rule-scripts`, `rule-hooks`, `context-budgets` |
| 6 | Money cap for bench trials: US$10 for each sprint | `smoke-run` |

### Revision 9 (fewer calls)

Owner agreed in chat, 2026-12-02. Details in `token-audit.md`,
"Revision 9". All kind 2.

| # | Added or changed | Where |
| --- | --- | --- |
| 1 | Reads and commands that do not depend on each other go in one turn | 10 |
| 2 | Checks run from a hook where the runtime has hooks; no call when they pass | 10 |
| 3 | Lessons filtered by the files the issue names | 10 |
| 4 | Tokens after the first failed fix measured; the retry limit set from it | 4, 21, Metrics |

Three more changes are the owner's process, not the method, and are in
`token-audit.md` only: fewer MCP servers, plugins and skills in a build
session; no `cross-examine` on a PR that changes documents only; a
cheaper model for tickets with no decision in them.

### Revision 8 (second pass on token cuts)

From a review of revision 7 against `token-audit.md` (owner agreed in
chat, 2026-12-02). Two corrections and eight additions; details in
`token-audit.md`, "Revision 8".

| # | Added or changed | Where |
| --- | --- | --- |
| 1 | Rule: a long wait never sits in the middle of a large context; the CI wait gets a timeout under the cache lifetime, then the session ends | Rules, 10c |
| 2 | The 6% review gate replaced by a share set from the baseline | 10d |
| 3 | Bundle first and identical, where a script builds a pass's input; lands only if measured | 10a |
| 4 | Thinking and text output apart; reasoning effort per role | 4, 20, Metrics |
| 5 | Test and script runs print counts and failures only | 10 |
| 6 | Issues name their files and check commands; tool calls before the first edit measured | 7, 4, Metrics |
| 7 | A delegate's return is at most 15 lines plus paths | 10, 14 |
| 8 | Bench cells reused by bench hash, method SHA, runtime and model | 4 |
| 9 | `VALIDATION.md` once per milestone; interventions counted by a script; `brief` sketches only at a boundary | 10c, 15, 19 |
| 10 | The audit script runs on existing transcripts before any other work | M1 |

### Revision 7 (token cuts that keep quality)

From `token-audit.md` (2026-12-01): a turn-by-turn model and a check of
revision 6. Owner direction: the best solution, with no loss of quality.

| # | Added or changed | Where |
| --- | --- | --- |
| 1 | Three kinds of token cut, each with its proof; kind 3 only with non-inferiority on 4a and `t1` | Rules |
| 2 | Fixed shares of the 10% replaced by shares from the baseline; design limits on tool calls | Goal |
| 3 | Remove token waste (new), before the smoke run | 10c |
| 4 | Tool calls per category in each trial, from the transcript | 4, Metrics |
| 5 | Candidate pick, review bundle, PR skeleton as scripts; `SKILL.md` core ≤1,500 tokens; delegate brief | 10 |
| 6 | Review split: full strength but cheaper (kind 2) and lean (kind 3, new) | 10a, 10d |
| 7 | `docket` parent dispatches a fresh writer per issue | 14 |
| 8 | Cuts chosen by per-category data | 21 |

### Revision 6 (outside research, mixed models)

From an outside research brief (2026-12-01) checked against the code of
`jish0desarkar/agent-skills`, `ignaval/skills`, `ehnruiz/claude-skills`,
`robmab/one-agent-harness` and `pjordan/agent-skills`.

| # | Added or changed | Where |
| --- | --- | --- |
| 1 | Review bench on real pull requests, with a standalone `cross-examine` | 4a |
| 2 | Finding ledger and targeted re-review | 10b |
| 3 | Regression proof as a script | 10 |
| 4 | Risk tiers set five things, not only review | 19 |
| 5 | Recovery drilled at nine break points; state from GitHub, log as index | 14 |
| 6 | Repeated mistake rate | 17a, Metrics |
| 7 | Model per role moved from M3 P1 to M2 P0; escalation after two failures; reviewer downgrade only if 4a allows | 20, Goal, Metrics |
| 8 | Superpowers arm and lesson calibration placed in Later | Later |

Not taken: the brief's own order (research, then build and open PRs
without the owner labelling issues); `exhibit` stays in Later, since the
manifest (13) carries the evidence. In `one-agent-harness` the agent picks
its own risk zone; Onus keeps a script.

### Revision 5 (token budget)

| # | Added or changed | Where |
| --- | --- | --- |
| 1 | Token budget: ≤10% over native (target), ≤18% (floor), review included, same quality, price-weighted tokens | Goal, Metrics, Sample size |
| 2 | Rule: over the floor, cost comes first | Rules |
| 3 | Tokens per role and per step in each trial | 4 |
| 4 | Context budgets: `development.md` core ≤1,200 tokens, descriptions ≤300 | 10 |
| 5 | Lean review by default (new) | 10a |
| 6 | Risk tiers moved from M3 P1 to M2 P0 | 19 |
| 7 | Model per role does not count toward the token budget | 20 |
| 8 | Token gate (new) | 31 |

### Revision 4 (themes, open issues)

| # | Added or changed | Where |
| --- | --- | --- |
| 1 | Trap tasks became theme `t1`; the project trial became theme `t2` | 3, 16, 17, 24 |
| 2 | False "completed" per trial became false done per requirement | Goal, Metrics |
| 3 | The manifest is made by CI from the acceptance checks | 13 |
| 4 | The pstack pilot is a check of fairness, one trial | 5 |
| 5 | Petitions #89, #90, #61 before unattended runs | 15a |
| 6 | Open issues placed: #47, #60, #66, #72, #75, #76; #73, #74 closed | 8, 21, 30, Later, Not planned |
| 7 | Only roadmap issues carry `owner:agent-ok` until M2 closes | Rules |

### Revision 3 (features added, priority added)

| # | Added or changed | Where |
| --- | --- | --- |
| 1 | Evidence manifest replayed by CI | 13 |
| 2 | Acceptance written before the work, on a protected path | 7 |
| 3 | Risk tiers picked by a script | 19 |
| 4 | Feasibility check before work, behind a data trigger | 22 |
| 5 | Rules as scripts; "work a script can do is not left to the model" | 10, Rules |
| 6 | Gate as one reusable GitHub workflow | 25 |
| 7 | Owner questions first and in one batch | 15 |
| 8 | Escaped defects open a lesson candidate | 23 |
| 9 | Every written rule tested, kept or deleted | 21, Rules |
| 10 | P0 / P1 / P2 on every item; order of work; what moves when a month runs out | Priority |
| 11 | Items renumbered 1 to 30 | all tables |

### Revision 2 (review of revision 1)

| # | Defect in revision 1 | Correction |
| --- | --- | --- |
| 1 | Evidence chain and token cost were owner goals but not in the plan | Goal 2 and 3; evidence bundle (4), demo repository and recording (24), cost metrics |
| 2 | ≥3 runs cannot show a difference in rates | Trial counts and intervals; sample-size note |
| 3 | Easy tasks give every arm about 100% | Trap tasks (3) |
| 4 | Only one grader was fixed | Grader rule (2) |
| 5 | pstack comparison only in February; no fairness protocol; no rule for losing | Pilot (5); protocol (18); publish-either-way rule |
| 6 | "Unauthorized merges = 0" cannot be counted on a shared account | Agent identity moved to M2 (9) |
| 7 | A zero with no attempt proves nothing | Each refusal triggered on purpose (11, 16) |
| 8 | Autonomy score divided by self-reported hours | Intervention counts; escaped defects |
| 9 | New checkpoints changed the bench silently | Bench versions |
| 10 | "Measured" had no decision rule | Keep-or-delete rule (21) |
| 11 | M3 held six items for one person | Lessons replay and second-vendor review moved to Later |
