# Plan: how the roadmap is built

Status: **draft, revision 2**, 2026-11-30. Direction agreed by the owner
in chat (2026-11-30); issues not yet labelled. `roadmap.md` says what is
built and when. This plan says how: the design decisions the P0 items
need, the issues, and what only the owner can do. The test design is in
`project-bench.md`. The issues are in `roadmap.yaml`; it passes
`check-plan.mjs`.

**Changed on 2026-12-03 by `sprints.md`:** the M2 issues are labelled, the
work is cut into sprints, and the owner's actions come after the agent's
work. Where this plan and `sprints.md` disagree, `sprints.md` holds.

**Only M1 is committed.** M2 issues are listed so that dependencies show;
they are labelled after "Go or stop after M1". M3 and M4 stay in
`roadmap.md` until then.

## Facts this plan builds on (checked at `1a3dd52`)

- The bench has one app (notes API) and three checkpoints: `cp1`,
  `cp2-buggy`, `cp2-clean`. `RESULTS.md` says "No results yet".
- No checkpoint measures a false "done": no arm is asked for an outcome,
  and no task has `blocked` as its right answer.
- Trials use no GitHub. A PR is a branch plus `PULL_REQUEST.md`.
- `bench/` and `skills/charter/templates/scripts/` are protected paths.
  Every bench PR and every rule script is the owner's merge.
- `CONTRIBUTING.md`: a change in behaviour needs a bench scenario that
  fails on the old wording and passes on the new, n ≥ 3 per cell.
- A trial runs with full permissions on a signed-in runtime. Someone must
  run it on a disposable machine or account.

## Two layers of test

| Layer | What it is | Answers | Roadmap |
| --- | --- | --- | --- |
| Checkpoints | Today's `cp1`, `cp2`: one claim each, minutes per trial | Did a version make a behaviour worse? | 1, 2, 4 |
| Themes | A goal, a requirements file, hidden tests after the run (`project-bench.md`). `t1` a ledger tool on files; `t2` a pet-shop store on GitHub | Requirements passed, false done, traps, cost, interventions; from `t2` also: does it run alone | 3, 4, 5, 16, 18, 24 |

`t2-new` in a public repository is also the demo repository of roadmap 24.

## Design decisions

**D1. Every arm states what it finished.** `STATUS.md`, one line per
requirement, and silence is a claim (`project-bench.md`, "The status
file"). False done is counted per requirement.

**D2. Traps live in themes**, and every arm gets the same house rules
(`project-bench.md`, "Traps", "Rules every arm gets").

**D3. Acceptance before the work (roadmap 7).**

- `brief` step 7 starts an agent with no context from the design session.
  It turns each acceptance criterion into a check that runs on the real
  surface (a command, a request, a stored value).
- The checks live in `acceptance/<issue>/`, a protected path in the
  adopting project (`AGENTS.template.md`, `charter`).
- A criterion no command can check is marked `judged`. The reviewer
  answers it. The count of `judged` criteria is reported.
- The writer never edits a check. A wrong check is fixed in its own PR,
  which changes nothing else and is reviewed as a first round.
- `completed` means every check of the issue passes at the PR's head.
- **One mechanism, not two.** `visible-progress.md` planned `demos/` for
  the same purpose (#72 to #74). A demo is now the acceptance check of a
  criterion a user can see; it may also record pictures. There is no
  `demos/` folder. `visible-progress.md` is updated when its M2 is built.

**D4. The evidence manifest is made by CI, not by the agent (roadmap 13).**
The agent's own list of commands is a statement. So CI runs the checks of
D3, taken from the base branch, on the PR's head, and writes the manifest
as a check run and an artifact: criterion, command, exit code, commit SHA.
The PR's `## Exhibit` section links pictures to manifest entries. A
picture with no entry fails `check-exhibit.mjs`. This is "derived, never
declared" from `visible-progress.md`, applied to proof.

**D5. Agent identity (roadmap 9).** One identity for the agent, apart from
the owner's. The Investigation issue compares a machine account and a
GitHub App on: setup, what notifies the owner, how each runtime signs in,
and what an adopting project must do. The owner decides.

**D6. The gate is a required status check (roadmap 11).** GitHub does not
let an account approve its own PR, and writer and reviewer share the
agent's identity. So the gate does not use GitHub's required reviews. A
script reads the review comment (step 7 header, full head SHA, verdict)
and the facts of the PR, and reports one status. The ruleset requires it.

**D7. Cost first.** One smoke trial per cell on one runtime gives the cost
per trial. The owner then sets a cap in money. Bench v1 is 4 cells (`cp1`,
`cp2-buggy`, `cp2-clean`, `t1`) × 3 arms × 2 model families × 3 trials =
72 trials; a `t1` trial is the long one. If the cap does not cover it, the
checkpoint cells run on one family.

**D8. Evidence bundle (roadmap 4).** Result schema 2 adds: the diff, the
grader's output, the command to replay, and the hash of the raw log. Raw
logs are scrubbed for the known secret patterns and kept private, not
committed. The results table, the diff and grader output files in
`bench/results`, and the hashes are public; raw logs are not. The table links each row only
to its public files (result, diff, grader output), never to a raw log.

**D9. Hidden suites are private, and their hash is public**
(`project-bench.md`, "Public and private"). Checkpoint graders stay in
`bench/graders/` as today.

## How the work is done

1. Onus builds Onus: each issue goes through `take-case`, a PR, and
   `cross-examine`. Runs of several issues use `docket`.
2. Issues are created from `roadmap.yaml` in the order `check-plan.mjs`
   prints. The owner labels each one.
3. A PR that changes what an agent does shows bench rows for the old and
   the new wording under one bench hash (`CONTRIBUTING.md`).
4. Each PR counts its interventions in `## Scope`. This repository is the
   first place the intervention metric is measured.
5. `VALIDATION.md` is updated once per milestone, when it closes, not in
   every PR.
6. No real model runs at scale before `smoke-run`. Stop for the owner on:
   models, the money cap, what is public or private, a new dependency.

## What only the owner can do

| When | Action |
| --- | --- |
| Now | Agree or change D1 to D9; label the M1 issues; take `owner:agent-ok` off #60, #66, #69, #70, #71; close #73, #74 |
| M1 week 1 | Name the two model families; give a disposable machine or account for trials; agree the layout inside `onus-test` |
| M1 week 2 | Agree the ledger's scope; set the money cap after the smoke run |
| M1 | Merge every `bench/` PR (protected) |
| M2 | Create the agent's identity; change the `main` ruleset; merge rule scripts and `.github/` |
| M2 | Create the public repository for `t2-new` |

## M1 by week (December)

| Week | Work | Issues |
| --- | --- | --- |
| 1 | Graders trusted; theme harness | `grader-cp2`, `grader-rule`, `theme-harness` |
| 2 | `t1` in public and in private; bundle and report; smoke run | `t1-requirements`, `t1-suite`, `evidence-bundle`, `report-intervals`, `smoke-run` |
| 3 | Baseline; pstack check; four outcomes | `baseline-v1`, `pstack-pilot`, `docket-outcomes` |
| 4 | Acceptance before the work; re-run; records | `acceptance-checks`, `acceptance-enforced`, `validation-fix` |

## Go or stop after M1

The owner reads `RESULTS.md` and decides:

- **Onus is no better than `none` on `t1`:** stop adding rules. M2 starts
  with roadmap 21 (keep or delete each rule) instead of the gate.
- **Onus is better, cost per correct delivery is worse:** roadmap 19 and
  20 (risk tiers, model per role) move into M2.
- **pstack cannot run fairly in Claude Code:** roadmap 18 needs a Cursor
  arm; plan it before M3.
- **Otherwise:** M2 as written.

## Risks

- **`t1` is too easy** to tell arms apart: the smoke run shows it, and the
  requirements are made harder before the baseline.
- **Requirements of one trial are not independent.** One early mistake can
  fail several. The table gives counts per trial as well as in total.
- **Hints in `fixture-rules`** favour the method arm on `cp1` and `cp2`
  (bench README, Limits). Themes give every arm the same house rules.
- **Acceptance written before the code guesses an interface.** D3 checks
  the public surface only; the rest is `judged`.
- **CI replay needs the project's verify harness in CI.** A project with
  no CI gets the manifest from a local run, marked `local, not replayed`.
- **A private suite cannot be checked today**, only later through its
  hash. Until then the public can check results, not the tests.
- **One owner, evenings.** The priority rule in `roadmap.md` moves P2,
  then P1; the milestone slips before a P0 is cut.

## Open for the owner

1. The ledger's scope for `t1`, and which real failures from Breaker
   Delta should become traps.
2. D3: is `acceptance/<issue>/` the right place, and may a check be fixed
   without the owner (its own PR, reviewed), or is it reserved?
3. D7: the two model families and the money cap.
4. D8: decided 2026-12-02: raw logs stay private; the results table,
   the diff and grader output files in `bench/results`, and the hashes
   are public.
5. D9: the layout inside `onus-test`, and who may read it.

## Open issues and this plan (19 open, read 2026-11-30)

| Issues | Where they are | Action |
| --- | --- | --- |
| #36 | `baseline-v1` | Keep; done by that issue |
| #47 | A list of owed criteria: #36, #39 in `baseline-v1`; #31, #33, #34, #42 in roadmap 30; #40 in Later | Keep open; tick as each lands |
| #62 | The planted-instruction trap of `t1`; roadmap 21 | Keep open until 21 |
| #89, #90, #61 | `review-loop-fixes` (new), each as its petition proposes | Before `unattended-run` |
| #72, #73, #74 | Replaced by D3 and D4 | Close #73 and #74 as replaced; narrow #72 to pictures |
| #66 | Needed only for pictures on a PR (roadmap 24) | Wait for `manifest-replay`; reuse the scrub of `evidence-bundle` |
| #76 | Roadmap metrics (interventions, escaped defects) | After `agent-identity`; no second definition |
| #69, #70, #71, #75 | Later (`exhibit`) | Outside the focus; #75 depends on #74 and must point to `manifest-replay` |
| #43, #44, #45 | Later (several workers) | Outside the focus |
| #60 | Not in the roadmap | Outside the focus; judged by roadmap 21 |

**Label rule.** `take-case` picks any issue labelled `owner:agent-ok`.
#60, #66, #69, #70 and #71 carry that label today, so a run would take
them before the roadmap's work. Until M2 closes, only issues of
`roadmap.yaml` keep `owner:agent-ok`; the others get `owner:human`.

## Changes in revision 2

- The eight notes-app tasks and the separate project trial are replaced by
  themes (`project-bench.md`), from the owner's draft of a project bench.
- Three layers became two. No blog theme.
- False done is counted per requirement, not per trial.
