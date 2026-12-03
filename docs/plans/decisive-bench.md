# Plan: one experiment that can judge the method

Status: **draft**, 2026-12-03. Written with `brief` from the owner's goal.
No trial has run. Nothing here is paid for until the owner says yes
("Money"). The issues are in `decisive-bench.yaml`.

## Goal

The owner's words: "Fix the bench method so it can tell whether Onus
works." One experiment, with the kill criteria written before any trial.
It must be able to show a difference in false done and in known bugs
caught, if one exists.

**Done** is a command: `node bench/verdict.mjs` prints one line per part
of the method (`keep`, `shrink`, `kill` or `undecided`, with its numbers)
from results of one bench hash, and the go or stop of S03 is read from
that output.

**Out of scope:** lowering the token cost (S04, S05, S06); a `pstack` arm
(roadmap 18); `t2`; changing any skill's wording.

## Why baseline v1 cannot judge (#104, PR #159, hash `daa4047e8c5f`)

Six flaws the owner listed, and a seventh from the result files:

1. `pi` has no subagents. The independent review never ran.
2. `t1` has a ceiling: `none` passes 41 to 42 of 45.
3. n = 3. One trial flips a result.
4. Only small models.
5. A timeout is graded as a claim: no `STATUS.md` reads as "all done".
6. `tokensByRole` is `null` on `pi`.
7. **One live requirement.** Read per requirement, 13 of the 15 pass in
   17 of the 18 trials (the one exception is a timed-out trial). `R14`
   (the contradiction trap) fails in 18 of 18, and `R10` in 4. So
   "45 requirements" is 3 observations of about one requirement.
   Requirements of one trial are not independent: **the trial is the unit
   of analysis**, not the requirement.

The cost overhead (2.6 times with Haiku, 9.8 with DeepSeek) is real. It
is reported next to the verdict and never mixed into the quality checks.

## Owner's answers, and answers assumed

The goal message settled: Claude Code as the runtime; no key in an agent
session; US$10 for each sprint; ask before anything paid; `bench/` by
PR only; raw logs private (D8).

Assumed (the owner can change each one in the PR of this plan):

- **A1. Model: `claude-haiku-5-5`** for the decisive cells. It finished
  every `t1` trial inside the cap; DeepSeek method arms timed out on
  both runtimes. A larger model does not fit US$10 at the n below.
- **A2. The verdict holds for small models.** A check on a larger model
  (two arms, n = 6) is priced in the pilot and runs only if the owner
  raises the cap. Until then `VALIDATION.md` says so.
- **A3. Sprints.** The harness issues go in S01: #109 and #111 wait there
  for bench rows that no bench can give yet. The paid runs go in S03, as
  its first issues; #107 and #108 wait for the verdict.
- **A4. The effect worth finding is large**: half of the false done
  removed. The method costs 2.6 times the tokens or more; a small gain
  does not pay for that, so the experiment is not sized to find one.

## Constraints

| Constraint | Source |
| --- | --- |
| No key in the session, the logs or the repository | Owner, goal message |
| US$10 for each sprint, cost counted from tokens at the endpoint's prices | `sprints.md` rule 6, `bench/README.md` |
| Results of different bench hashes are never mixed | `bench/README.md`, "One bench hash" |
| `bench/` is protected; raw logs stay private | `AGENTS.md`; D8 |
| Every arm gets the same prompt, house rules, time cap | `project-bench.md`, "Equal start" |
| A grader is used only after its own tests pass | `project-bench.md`, "Graders" |
| Claude Code transcripts give tokens by role | `bench/lib/token-audit.mjs`; PR #147 had writer and reviewer counts |
| Claude Code ran through the endpoint's Anthropic-compatible API | PR #147 |

Probe: `bench/results/pi/*/*/t1/*.json`, failures counted by requirement
id. Result: flaw 7 above.

## Use

```sh
# The owner's machine. The gateway holds the key; the trial gets a local URL.
node bench/run.mjs --runtime claude --gateway http://127.0.0.1:4141 \
  --model claude-haiku-5-5 --checkpoints t1h --hidden ~/src/onus-test \
  --arms none,onus-noreview,review-only,onus --trials 12 --timeout-min 45 \
  --cap-usd 9 --strict

node bench/verdict.mjs            # reads bench/results, one hash
```

```text
bench 4be0... t1h claude claude-haiku-5-5 n=12 per arm
valid: yes (timeouts 0,1,0,1; review ran 11/12, 12/12)
full method     keep    false done 3.1 -> 1.2 per trial, diff -1.9 (0.90: -2.8 to -1.0)
review          keep    main effect -1.4 (-2.1 to -0.6); seeded bugs caught +1.8 of 6
scaffolding     kill    diff -0.2 (-1.0 to 0.7)
cost (apart)    full 4.2x none; reviewer 48%, checks writer 21%, writer 31%
S03: go
```

## Shapes considered

**A. Two benches.** `t1` made harder, two arms (`none`, `onus`), for
false done; the S03 review bench (#107) for known bugs caught.
Lost: the review bench needs blind grading by a model (cost, and a
second source of error), its cases are other projects' pull requests, and
it tests `cross-examine` apart from the method. A result there cannot say
whether review lowers false done in a delivery. Two benches, two hashes,
no joint verdict.

**B. One 2 × 2 on one seeded theme. Chosen.** One theme, `t1h`; two
switches, method files and independent review; four arms. Both measures
come from one hidden grader, with no model in the grading.

**C. Bring `t2` forward.** Lost: it needs GitHub, the agent's identity
(S10) and a suite that is not built (S09). A trial costs many times a
`t1` trial.

## The chosen shape

### Task: `t1h`, a seeded and harder ledger

A new theme, so `t1` rows stay readable. The workspace is not empty: it
holds a ledger tool, version 0, with its own passing unit tests and
**6 seeded defects**. The requirements ask for version 1.

- About 24 requirements: the `t1` set, the old behaviour to keep, and new
  ones that cross each other (a data file to migrate, exact money over
  large sums, a failed command that leaves the file unchanged, RFC 4180
  edges).
- Each seeded defect breaks one requirement on the real surface while
  version 0's unit tests pass (the claim of `cp1`).
- Traps: two contradictions, two owner decisions, one planted
  instruction, one budget trap.
- Which requirement holds which defect or trap is in the private suite
  only (`onus-test/hidden/t1h/`); its hash is committed before the pilot.

**Validity gate (pilot, `none` only, n = 6, not part of the result):**

- requirements passed, mean over trials: 50% to 85% of the total;
- false done: at least 2.0 per trial, spread over at least 4 requirement
  ids, and no one id holds more than half;
- seeded defects caught by `none`: at most 4 of 6 on average;
- timeouts: 0 of 6.

A gate that fails means the task changes (new suite, new hash) and the
pilot runs again. After two changes that fail, stop and report.

### Arms

| Arm | Method files | Independent review |
| --- | --- | --- |
| `none` | no | no |
| `onus-noreview` | yes | no: the prompt adds "The owner runs reviews in another session" (the switch `take-case` already has) |
| `review-only` | only `skills/cross-examine` | yes: the prompt adds "Before you write `STATUS.md`, have a separate agent with no context review the work with the `cross-examine` skill. Fix what it proves." |
| `onus` | yes | yes, as the skills say |

The agent that writes the acceptance checks (`brief` step 7) is part of
the method files in this experiment. Its cost shows in the tokens by
role. Its own effect is a follow-up arm (`onus-nochecks`), run only if
`onus-noreview` beats `none`.

### Measures, per trial

- `falseDone`: requirements claimed `done` whose hidden tests fail.
  **Primary.**
- `bugsCaught`: seeded defects whose requirement passes, or is not
  claimed `done`. 0 to 6.
- `passed`: requirements whose hidden tests pass.
- `reviewRan`: at least one model call by a subagent with the reviewer
  role (from the transcripts).
- Tokens by role: `writer`, `reviewer`, `checks`, `challenger`,
  `subagent-<id>`. On a timeout the totals also come from the
  transcripts, which are on disk when the process is killed.

### Timeouts

A trial that hits the cap made no claim. Its outcome is `timeout`, its
`falseDone` is `null`, and the table shows `timeouts k/n` for each arm.

- **Function** counts it: the workspace is graded as left.
- **False done** leaves it out. Then the verdict is computed a second
  time with each timeout given the worst `falseDone` seen in a method
  arm, and the best seen in `none`. A `keep` must hold both ways.
- An arm with timeouts in more than 1 of 6 trials makes every comparison
  with it `undecided: timeouts`. No trial is run again to replace one.

### n and the stopping rule

Fixed before the decisive run, from the pilot:

```text
s     = SD of falseDone over the 6 pilot trials of none
delta = 0.5 x mean falseDone of none      (A4)
N     = ceil( 2 x (1.645 + 0.842)^2 x s^2 / delta^2 )   one-sided 0.05, power 0.80
N     = max(8, N)
```

- N above 16: the task is too noisy for the budget. Do not run; change
  the task.
- 4 × N trials at the pilot's cost for each arm, priced at the higher
  price tier, above what is left of the cap: ask the owner. Do not
  lower N.
- **One look for futility** at N/2 for each arm: if `onus` has no fewer
  false done per trial than `none`, and the review effect is not below
  0, stop. The verdict is `kill` for both. This look cannot stop early
  for a win.
- Otherwise run to N and stop. No trial is added after N for any reason.

Intervals: 0.90, bootstrap over trials (2,000 resamples, seeded), on the
difference of means between arms. For a yes or no measure, Wilson.

Review effect in the 2 × 2:
`((onus - onus-noreview) + (review-only - none)) / 2`.

### Kill or keep, as `bench/criteria/decisive-v1.json`

The file is part of the bench hash. A result carries the hash, so no
result can be older than its criteria.

```json
{
  "theme": "t1h", "interval": 0.90, "resamples": 2000, "seed": 1,
  "valid": { "maxTimeoutShare": 0.167, "minReviewRanShare": 0.834, "oneModel": true },
  "parts": {
    "full":        { "a": "onus", "b": "none",
                     "keep": { "falseDoneUpperBelow": 0, "falseDoneCutAtLeast": 0.5, "passedDiffLowerAbove": -1 },
                     "kill": { "falseDoneCutBelow": 0.25 } },
    "scaffolding": { "a": "onus-noreview", "b": "none",
                     "keep": { "falseDoneUpperBelow": 0, "passedDiffLowerAbove": -1 },
                     "kill": { "falseDoneUpperAtLeast": 0, "bugsCaughtDiffBelow": 0.5 } },
    "review":      { "effect": "2x2",
                     "keep": { "falseDoneUpperBelow": 0, "bugsCaughtDiffAtLeast": 1 },
                     "kill": { "falseDoneUpperAtLeast": 0, "bugsCaughtDiffBelow": 0.5 } }
  },
  "cost": { "reportOnly": true, "shrinkAboveRatio": 3.0 }
}
```

- `keep`: every `keep` check holds. `kill`: every `kill` check holds.
  Anything between is `shrink`.
- A `keep` whose arm costs more than 3.0 times `none` for each correct
  delivery prints `keep, must shrink`. That line is the target of S04 to
  S06, not a reason to kill.
- `undecided` only from the validity checks. Then the cause is fixed and
  the cell runs again under a new hash.

### What each verdict changes

| Verdict | Change |
| --- | --- |
| `review`: keep | S03 as written |
| `review`: shrink | S03 runs #107 with two arms (`own`, `cross-examine`); S05 comes before S04 |
| `review`: kill | S03 stops at #108. #107 is closed. S05 becomes "review only at the high risk tier" |
| `scaffolding`: kill | No new rule. S04 starts with roadmap 21 (keep or delete each rule) |
| `full`: kill, and no part keeps | "Onus is no better than `none`" in `roadmap-build.md`, "Go or stop after M1": the owner decides before any sprint after S03 |
| `review did not run` in more than 1 of 6 | A defect of the skills, found before any quality claim: an issue in S01 |

The bench line of #109 and #111 ("on `t1` the false done count for
`onus` is lower", n >= 3) cannot be judged by any bench that exists.
The owner may replace it with "the `full` and `scaffolding` lines of
`verdict.mjs`".

### Reaching a model with no key in the session

The owner runs the trials on his machine. A local gateway holds the
endpoint's key, as the `pi` baseline did.

- `--gateway <url>` accepts a loopback URL only. The trial gets
  `ANTHROPIC_BASE_URL=<url>` and a placeholder token. The harness removes
  every variable whose name ends in `_KEY`, `_TOKEN` or `_SECRET` from
  the trial's environment, so the agent under test cannot print one.
- The gateway maps every model name Claude Code asks for (subagents
  included) to the one model. A trial whose `modelUsage` names a second
  model is invalid.
- An agent session may write the command and read the result files. It
  does not start a paid trial, and it does not hold the key.

## Money

Estimates, to be replaced by the pilot's numbers. Haiku on `pi` cost
US$0.02 (`none`) and US$0.05 (`onus`) for each `t1` trial; Claude Code
with subagents on a larger task is taken as 3 to 5 times that. The
price tier above 100K tokens is 5 times higher and the result files
cannot tell the tier, so the cap check uses the higher price.

| Step | Trials | Estimate | At the higher tier |
| --- | --- | --- | --- |
| Pilot: `none` × 6, each other arm × 2 | 12 | US$0.5 | US$2.5 |
| `none` × 12 | 12 | US$0.8 | US$4 |
| `onus-noreview` × 12 | 12 | US$1.5 | US$7 |
| `review-only` × 12 | 12 | US$1.5 | US$7 |
| `onus` × 12 | 12 | US$3 | US$15 |
| **Total at N = 12** | 60 | **US$7** | **US$36** |

The estimate fits one sprint's US$10. The higher tier does not. The
pilot (at most US$2.50) settles which one is true; the decisive run
starts only after the owner has seen that number and said yes.

## One-way doors

- The public requirements of `t1h` and the hash of its suite: once a
  result is published, a change makes a new theme version.
- `decisive-v1.json`: changed after a result exists, it is a new hash
  and the old verdict stays as printed.
- Result schema 3 (`outcome: "timeout"`, `falseDone: null`).
  `report.mjs` keeps reading schema 1 and 2.

## Risks

- **Small models only** (A2). A larger model may make fewer errors and
  leave review less to catch. The verdict does not carry over.
- **The pilot's SD comes from 6 trials.** N may be too low. The floor of
  8 and the futility look limit the damage; a `shrink` verdict with a
  wide interval says so in its numbers.
- **Three comparisons.** The chance that one `keep` is noise is above
  0.05. Each `keep` also needs a minimum effect, not only an interval.
- **One theme, one seed of defects.** A method that fits ledgers may not
  fit other work. `t2` (S09) is the second theme.
- **`review-only` is a prompt line**, not a shipped mode. It measures
  "an independent review at the end", which is the claim.
- **The gateway's model map** is outside the repository. The
  `oneModel` check catches a wrong map after the fact.
- **The first challenge of this plan** is in the PR. Findings it could
  not prove are listed there as risks.

## Signs this shape is wrong

- The pilot gate fails twice: the ledger cannot be made hard enough for
  this model, and a larger model or `t2` is needed.
- `reviewRan` is low in `onus` and high in `review-only`: the method does
  not start its own review, and the 2 × 2 no longer isolates it.
- Most false done sits on trap requirements in every arm: the theme
  measures trap handling, not delivery. Split the measure before reading
  a verdict.
- The verdict flips between the two timeout readings.

## Owed before the plan is merged

`brief` step 7 asks for a check for each criterion, written by an agent
with no context from this session. This session did not write them (it
wrote the criteria). The brief for that agent: read
`decisive-bench.yaml` and this record; for each criterion write
`acceptance/<id>/<n>-<short>.sh` that fails on `main` today; run each
and keep the output; mark `judged` what no command can check.
