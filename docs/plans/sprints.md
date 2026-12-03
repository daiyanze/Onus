# Plan: the roadmap in sprints

Status: **agreed by the owner in chat**, 2026-12-03. `roadmap.md` says
what is built. This plan says in which small steps, and what the owner
does at the end of each. The issues are in `roadmap.yaml` and, for the
exhibit, in `visible-progress.yaml`.

## Why

The owner does not have the context to join each task, so each task that
waits for the owner stops the roadmap. On 2026-12-03 one pull request
(#147, a change to `bench/`) held nine open issues of M1.

A large milestone also ends with too much to show and to test at once.

## The cycle

```text
sprint: the agent builds, no owner action
  -> exhibit: what the sprint produced, with evidence
  -> Try it: tests the owner may do
  -> next sprint starts
```

The run does not wait for the owner's tests, or for the merge.

## Rules

1. **Small sprints.** A sprint has 2 to 4 agent issues and one sentence
   that says what it shows. A sprint is a GitHub milestone, `S01` to `S10`.
   `M1` and `M2` stay as the names of the roadmap's phases.
2. **The agent's label on all work the agent can do.** An issue has
   `owner:agent-ok` when the agent can finish it alone.
3. **The owner's part comes after.** An acceptance line that only the
   owner can meet moves to one issue for each sprint,
   `Owner: after <sprint>` (`owner:human`). No agent issue names an
   owner issue in "Depends on". An agent issue whose only open line is
   the owner's is closed with `deferred-verification`.
4. **A default instead of a question.** When the agent can pick the most
   reasonable option, it picks it, and writes the pick and the reason
   in the PR. The owner can change it at the exhibit.
5. **Sprint branch.** The PRs of a sprint merge into `sprint/<name>`
   under a `docket` grant, protected paths included. `main` changes
   only when the owner merges the sprint's PR, one for each sprint
   (issue `sprint-branch`). Until that issue is merged, a PR that
   changes a protected path still waits for the owner.
6. **Money.** Bench trials with real models: at most US$10 for each
   sprint, through the OpenCode Go endpoint. At the cap the run stops
   the trials and reports. S03 has US$20, for the experiment of
   `decisive-bench.md` (owner, 2026-12-03). The smoke run measured about US$2 to US$4
   and about 10 hours for a full baseline on one model (PR #147).
7. **Sprint end.** An exhibit, then `## Try it`: at most 5 tests the
   owner may do, each with what to do, what to see, the minutes (5 at
   most), and `phone` or `desk` (issue `sprint-close`). Until the
   exhibit skill is built (S02), the agent writes the exhibit by hand
   in the same form, and `check-exhibit.mjs` checks it.

## Sprints

| Sprint | Issues | It shows |
| --- | --- | --- |
| S01 Baseline numbers | Done: #103, #104, #116, #100, #148. Open: #109, #110, #111; the harness of `decisive-bench.md`: #162, #163, #164, #165, #166, #167, #168, #172 | Baseline v1 in one table (done, PR #159). Then the harness on fixtures: `verdict.mjs` prints each verdict, the four arms in a dry run, `t1-hard`'s suite passes, no key in a trial |
| S02 Exhibit | #69, #70, #71, `sprint-close`; #66 if time remains | An exhibit of this sprint, made by the exhibit skill |
| S03 Review bench and pstack | `t1-hard-pilot`, `decisive-run`, then #107, #108 as the verdict allows (`decisive-bench.md`) | Known bugs caught and false positives for three reviews; where pstack did better |
| S04 Rules as scripts | #118, `rule-hooks`, `context-budgets`, #119 | The rule scripts on fixtures; fixed context tokens before and after |
| S05 Tiers first | #122, #130 (it closes the petitions #89, #90, #61) | Each PR sorted into `full`, `skip` or `light` by the script, with a skip record for `skip`; a review that ends after one call on red or pending CI |
| S06 Cheaper review | #120, #123, #121, #124 | Review tokens before and after, with known bugs caught not lower; blocking findings proved by a test run; cost per correct delivery with the model map |
| S07 Merge gate | #125, #127, #72 | Each of the seven refusals triggered once; a manifest made by CI |
| S08 Long runs | #128, #129 | Nine break drills resumed with no duplicate work; interventions counted by a script |
| S09 Theme t2 | #131, #132, #133 | The pet-shop suite scoring a reference store, an empty repository and a known-bad result |
| S10 Unattended run | #117, #126 (owner), then #134 | The public record of an unattended run |

**Review cost (roadmap revision 11, `token-audit.md`).** Tiers come
before the review items: the review items of S06 run inside a tier, and
#122 needs the scripts of S04 (#118), not the finding ledger. #122, #120,
#123 and #121 wait for the `review` verdict of S03:

- `keep`: S05 and S06 as written.
- `shrink`: #118 and #119 are built first, then S05 and S06, then the
  rest of S04 (`decisive-bench.md`: review before the other scripts;
  #122 and #120 need those two scripts).
- `kill`: #120 and #121 are closed, not tuned; #123 is closed; S06 keeps
  #124. #122 still lands: `full` keeps today's `cross-examine`, `light`
  runs script checks only.

Placed with no new issue: review after green goes in #130 (S05), since it
changes the same `cross-examine` step 1 and does not wait for the
verdict; the reviewer agent type and its tool allowlist go in #151 (S04),
which owns the fixed context. The critic experiment is in "Later".

In S01 the code of #109, #110 and #111 is merged. Baseline v1 cannot
judge their bench lines (`decisive-bench.md`), so #109 and #111 close
with `deferred-verification` and `decisive-run` (#170, S03) posts the
verdict lines on them.

M3 and M4 are cut into sprints when S08 closes. Three open issues wait
for them, in no sprint: #62 and #60 (judged by roadmap 21) and #47 (the
list of owed field checks, roadmap 30).

Closed on 2026-12-03 as not planned for now, because no sprint holds
them: #43, #44, #45 (several workers) and #75, #76 (accepted outputs, the
owner's track record). Their designs stay in `multi-agent.yaml` and
`visible-progress.yaml`.

## What only the owner does

| When | Action |
| --- | --- |
| Now | Merge #147; merge the PR of `sprint-branch` when it is ready |
| Each sprint end | Merge the sprint's PR. Optional: the `Try it` tests |
| Before S10 | Create the agent's identity (#117); change the `main` ruleset (#126); create the public repository for `t2-new` |
| Any time | `git push origin t1-v2` in `onus-test`; the grader audit of ten trials; the check of five review gradings |

An agent session also needs access to `onus-test` and to the endpoint's
key. Without them it reports which issue it could not do.

## What this changes in `roadmap.md`

- "No new skill until M1 and M2 close": the exhibit skill is the one
  exception. The owner needs it to see each sprint (S02).
- `exhibit` moves from "Later" to S02: #69, #70, #71, with #66 optional.
  #75 and #76 stay in "Later".
- "M2 issues are labelled after the go-or-stop review of M1"
  (`roadmap-build.md`): replaced. The M2 issues are labelled now. The
  owner can stop or change the order at any exhibit; the four cases of
  "Go or stop after M1" are read at the S03 exhibit.
- `rule-scripts` (#118) is split in three: `rule-scripts`, `rule-hooks`,
  `context-budgets`.
- `merge-gate` and `t2-suite` no longer wait for `agent-identity`: they
  are built on the shared account, and the check that needs the identity
  is done in S10. `review-loop-fixes` no longer waits for the petitions
  it settles.

## Signs this shape is wrong

- The owner is asked for something in the middle of a sprint.
- A sprint's exhibit needs more than 10 minutes to read on a phone.
- Owner issues stay open across three sprints, and later work rests on
  what they would have checked.
- A sprint PR to `main` is too large for the owner to judge its
  protected files.
