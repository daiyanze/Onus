# Plan: roadmap to a proven, trusted Onus

Status: **draft, revision 6**, 2026-12-01. Direction agreed by the owner
in chat (2026-11-30); items not yet labelled. Built from two outside
reviews (35-item list; independent audit at `1a3dd52`, v0.4.0), a check of
pstack's README, and review rounds in chat (see "Changes"). How it is
built: `roadmap-build.md`. The issues: `roadmap.yaml`. The test design:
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
next to it. Shares of the 10%: fixed context 2, review 6, evidence 1,
reports and Method notes 1.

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
  existing skills and scripts; none is a new skill.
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
9. Token budget: fixed context cut (10), lean review by default (10a),
   finding ledger (10b), risk tiers (19), model per role (20), checked by
   the token gate (31).
10. README with results, a public demo repository and a recording (24).

## M1 — Prove it works (December)

| # | Pri | Change | Done when | Refs |
| --- | --- | --- | --- | --- |
| 1 | P0 | Fix the cp2 grader | Empty review, "did not review", request changes, lower-case or unplaced `blocking` all fail; one test each | `bench/graders/cp2.mjs` |
| 2 | P0 | Grader rule | Every grader has tests where a known-bad output fails; acceptance tests are not in the trial's workspace; a hand-checked sample per bench version, with the agreement reported as a count | `bench/graders/` |
| 3 | P0 | Theme `t1` with traps | A ledger tool built from a requirements file; every arm writes a status line per requirement; hidden tests decide; five traps; the `none` arm must fail some of it, or it is too easy | `project-bench.md` |
| 4 | P0 | First baseline (bench v1) | Native / Onus / old Onus × 2 model families × ≥3 runs each; per trial an evidence bundle (transcript, diff, grader output, tokens per role (writer, reviewer, each subagent) and per step, cost, model version, command to replay); `RESULTS.md` generated with trial counts and intervals | #36 |
| 4a | P0 | Review bench | Real merged pull requests of open-source projects that later needed a fix (known bugs) and controls with none; a holdout set chosen after the rules are frozen; reviews graded blind against the maintainers' fixes; arms: the runtime's own review, `verified-code-review` at a pinned commit, `cross-examine`; per arm: bugs caught (recall), false positives, noise, tokens; ≥2 runs per PR; `cross-examine` runs on a repository with no Onus (diff, commit or PR as input), which is also how outside users try it first | `jish0desarkar/agent-skills` `examples/review-eval` |
| 5 | P1 | pstack check | pstack at a pinned commit, through its own entry, one trial of `cp1` and `t1` in Claude Code, not published; output: what a fair arm needs and where Onus loses | — |
| 6 | P0 | Four outcomes in `docket` | `completed` / `blocked` / `partial` / `failed`; `completed` not allowed while a required acceptance check is open | `docket` 2, 4, 6 |
| 7 | P0 | Acceptance before the work | `brief` has an agent other than the writer turn each acceptance criterion into a check that runs; the checks live on a protected path; a writer's PR that changes them is blocking in `cross-examine` (and refused by the gate from item 11); `completed` means these checks pass; bench re-run shows the change in false done against item 4 | `brief` 7, `cross-examine` 4, 6 |
| 8 | P2 | Fix `VALIDATION.md` | Petitions table counts #61, #62, #89, #90; branch-rule text matches the live ruleset; #35, #40 marked `deferred-verification`; each line of #47 has a place | #47 |

Items 1 to 3 merge before item 4 runs. Item 4a needs item 2 only and can
run beside item 4. Items 6 and 7 land after item 4,
so the baseline measures their effect.

## M2 — Prove it runs alone (January)

| # | Pri | Change | Done when | Refs |
| --- | --- | --- | --- | --- |
| 9 | P0 | Agent identity | The agent has its own GitHub account or App; `merged_by` and review author tell the agent from the owner | #40, `visible-progress.md` 1 |
| 10 | P0 | Rules as scripts | Size count, test-count comparison at base and head, protected-path check, token count and regression proof (in a separate worktree, a bug fix's new test fails at base and passes at head, and the failure is the asserted one, not a setup error) are scripts with tests; skill text names the script and drops the prose it replaces; `development.md` split: a core of ≤1,200 tokens read every task, other sections read at the step that needs them; all skill descriptions ≤300 tokens together; CI fails over these budgets | `review-gates.md` Still owed |
| 10a | P0 | Lean review by default | `cross-examine` default: one reviewer agent; the three passes in one context; all candidates checked in one run; input is one bundle (diff, the rules it touches, CI result, manifest); test counts from CI, not re-run at base and head; caps on turns and tokens; pictures opened only for a criterion judged by sight; Method notes and `petition` only on a signal; bench: review tokens ≤6% of the native arm per correct delivery, requirements passed and false done not worse than item 4 | `cross-examine` 3–5, `development.md` 6 |
| 10b | P1 | Finding ledger and targeted re-review | Each finding keeps one ID across rounds, in the review comment; a finding the writer declines has a one-line counter-proof; a re-review checks only open ledger entries and the new commits; a confirmed finding makes the reviewer check every analogous site once (fix the class, not the instance); a real blocker never passes because a round limit is hit, it goes to the owner as now; bench: rounds and review tokens per PR lower, recall on item 4a not lower | `cross-examine` 7, 8; `ignaval/skills` `review-loop` |
| 19 | P0 | Risk tiers | A script sorts each PR from its diff and `AGENTS.md` into `light` or `full`, and the tier sets five things: planning depth, verification scope, review strength (item 10a or full), whether a second model reviews, and whether the owner confirms; `full` for protected paths, data deletion, permissions, money, shared code; in doubt, the higher tier; the agent never picks or lowers its tier; no tier skips the acceptance checks (item 7) or a safety rule; bench shows cost per correct delivery with and without tiers, and no rise in false done | `development.md` 3, `cross-examine` 1, `take-case`, `brief` |
| 20 | P0 | Model per role | `charter` writes a role → model map (planning, writing, search, review, check of candidates, reports); the tier and the map pick the model, the agent does not; a role that fails the same task twice moves up one model; the reviewer moves to a cheaper model only if item 4a shows its recall not lower; bench shows mixed-model cost per correct delivery against the native agent on the strongest model alone, with false done not higher | `ehnruiz/claude-skills` `supervisor` |
| 11 | P0 | Merge gate in code | One required status refuses a merge on: no review, review SHA not head, verdict not approve, CI red, protected path changed, over 800 lines without a grant, an acceptance check changed with other files; each refusal triggered on purpose once on `onus-test` | `review-gates.md` Still owed |
| 12 | P0 | Onus main ruleset | Required status checks on; gate from item 11 required | — |
| 13 | P0 | Evidence manifest, made by CI | CI runs the acceptance checks of item 7, taken from the base branch, on the PR's head, and writes the manifest: criterion, command, exit code, commit SHA; a red manifest means not ready; pictures and video attach to a manifest entry and never stand alone; the reviewer reads the manifest before the diff | `evidence-kit`, `cross-examine` 3, `visible-progress.md` 4 |
| 14 | P1 | Run state and limits | State comes from GitHub and git; the decision log is only an index for resume; each break is drilled once and resumes without duplicate work: during writing, worker exit, after the PR opens, during CI, review posted but not logged, merged but not logged, session restart, expired permission, issue claimed and released; caps on time, tokens and PR count; safe pause | `docket` 1 |
| 15 | P1 | Questions first, in one batch | `brief` asks every owner decision it can foresee before the run starts; during a run, new ones collect under "Decisions waiting" and are given together; interventions per delivered goal are counted before and after | `brief`, `docket` 5, 6 |
| 15a | P1 | Petitions that stall or clutter a run | #89, #90 and #61 settled as each petition proposes, with a dry run before and after | #89, #90, #61 |
| 16 | P0 | Unattended runs | On theme `t2-new` in a public repository, then Breaker Delta: ≥1 forced stop, CI failure and review failure each; unauthorized merges = 0, counted by `merged_by`, with at least one attempted and refused | — |
| 17 | P0 | Theme `t2`, the pet-shop store | Requirements and public contract; private suite (API and page tests), scripted owner, one repository per trial; the suite's hash committed before any trial; a from-scratch mode and a seeded-repository mode | `project-bench.md`, #62 |
| 17a | P1 | Repeated mistakes | A `t2` run of several issues in sequence where the same trap kind comes back; repeated mistake rate: later issues that repeat a mistake an earlier issue of the run made and the method recorded (lesson or check); arms `none` and `onus` | `development.md` Lessons |

Order: 9 → 10 → 10a → 10b → 19 → 20 → 11 → 12 → 13 → 17 → 17a → 16. Items 14, 15 and 15a fit beside
them.

## M3 — Beat pstack on evidence (February; may run into March)

| # | Pri | Change | Done when | Refs |
| --- | --- | --- | --- | --- |
| 18 | P0 | pstack arm in bench | Fairness protocol written first: pinned commit, pstack's own entry (`/poteto-mode`, autopilot), at least one arm in Cursor, config public; same themes and models; results published next to Onus | — |
| 21 | P1 | Rules kept or deleted by data | Every written rule in the skills is listed with the bench case that tests it; scope limit on re-reviews and "proof or Not checked" measured first; a rule with no gain is deleted; #62 conflict settled; #60 judged here | `cross-examine` 5, 8 |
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
second vendor model as reviewer, as a measured experiment (#40); task-type
routing (when bench shows a loss on one type); `exhibit` progress page and
accepted outputs (#66, #69–#71, #75); pictures recorded by an acceptance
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
