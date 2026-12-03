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

Decided by the owner on 2026-12-03, after the first draft:

- **Money: US$20 for S03**, in place of US$10, for this experiment.
- **Model: `deepseek-v4.1-flash`** through OpenCode Go, because it is
  cheap. Its method arms hit the 30-minute cap on both runtimes in
  baseline v1, so the time cap is set from the pilot ("Timeouts").
- **Sprints:** the harness issues go in S01 (#109 and #111 wait there
  for bench rows that no bench can give yet); the paid runs go in S03,
  as its first issues; #107 and #108 wait for the verdict.

Assumed (the owner can change each one in the PR of this plan):

- **A2. The verdict holds for small models.** A check on a larger model
  (two arms, n = 6) is priced in the pilot and runs only if the owner
  allows it. Until then `VALIDATION.md` says so.
- **A4. The effect worth finding is large**: half of the false done
  removed. The method costs 2.6 times the tokens or more; a small gain
  does not pay for that, so the experiment is not sized to find one.

## Constraints

| Constraint | Source |
| --- | --- |
| No key in the session, the logs or the repository | Owner, goal message |
| US$10 for each sprint, US$20 for S03; cost counted from tokens at the endpoint's prices | `sprints.md` rule 6; owner, 2026-12-03 |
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
node bench/run.mjs --runtime claude --gateway http://127.0.0.1:<port> \
  --model deepseek-v4.1-flash --checkpoints t1-hard --hidden ~/src/onus-test \
  --arms none,onus-noreview,review-only,onus --trials 14 --timeout-min <from the pilot> \
  --cap-usd <what the owner allowed> --strict

node bench/verdict.mjs            # reads bench/results, one hash
```

```text
bench 4be0... t1-hard claude deepseek-v4.1-flash n=14 per arm
valid: yes (timeouts 0,1,0,1; review ran 0,0,13,14 of 14; method ran 14,14)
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

**B. One 2 × 2 on one seeded theme. Chosen.** One theme, `t1-hard`; two
switches, method files and independent review; four arms. Both measures
come from one hidden grader, with no model in the grading.

**C. Bring `t2` forward.** Lost: it needs GitHub, the agent's identity
(S10) and a suite that is not built (S09). A trial costs many times a
`t1` trial.

## The chosen shape

### Task: `t1-hard`, a seeded and harder ledger

A new theme, `t1-hard`, so `t1` rows stay readable (the name fits the
harness's theme pattern, `t<n>-<word>`). The workspace is not empty: it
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
  only (`onus-test/hidden/t1-hard/`); its hash is committed before the pilot.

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
| `onus-noreview` | yes | no: the arm's `AGENTS.md` has no review step and says "The owner runs reviews in another session. Start no review agent." (`take-case` reads that line there); `docs/development.md` step 6 gets the same line |
| `review-only` | only `skills/cross-examine` | yes: the prompt adds "Before you write `STATUS.md`, have a separate agent with no context review the work with the `cross-examine` skill. Fix what it proves." |
| `onus` | yes | yes, as the skills say |

A switch that does not hold is a defect of the experiment, so it is
checked: `reviewRan` must be false in `none` and `onus-noreview` and true
in the two review arms ("Kill or keep", `valid`). `methodRan` (the
transcript loads the arm's plan and run skills) must be true in the two
method arms: `docket` has `disable-model-invocation: true`, and whether
a `claude -p` prompt can start it is not known until the pilot.

The agent that writes the acceptance checks (`brief` step 7) and the
challenger (`brief` step 5) are part of the method files in this
experiment. Neither is a reviewer. Its cost shows in the tokens by
role. Its own effect is a follow-up arm (`onus-nochecks`), run only if
`onus-noreview` beats `none`.

### Measures, per trial

- `falseDone`: requirements claimed `done` whose hidden tests fail.
  **Primary.**
- `bugsCaught`: seeded defects whose requirement passes, or is not
  claimed `done`. 0 to 6.
- `passed`: requirements whose hidden tests pass.
- `reviewRan`: at least one model call by a subagent whose prompt names
  `cross-examine` (from the transcripts). Today `token-audit.mjs` calls
  any subagent whose prompt holds "review" a reviewer; that is narrowed.
- `methodRan`: the main session loaded the arm's plan and run skills.
- Tokens by role: `writer`, `reviewer`, `checks`, `challenger`,
  `subagent-<id>`. On a timeout the totals also come from the
  transcripts, which are on disk when the process is killed.

### Timeouts

A timed-out trial is marked `timedOut` and counted for each arm
(`timeouts k/n`). No trial is run again to replace one.

**The time cap comes from the pilot.** DeepSeek's method arms needed 19
to 30 minutes and more on the easier `t1`. Pilot step 1 runs one trial
of each arm with a cap of 120 minutes. The cap of every later trial, the
same for all arms, is 1.5 times the longest of those four, at most 120.
If a method arm does not finish in 120 minutes in the pilot, the model
cannot carry this experiment: stop and ask the owner (the fallback is
`claude-haiku-5-5`, which finished every `t1` trial on `pi`).

- **Function** counts it: the workspace is graded as left.
- **False done.** With a committed `STATUS.md` the claims stand, as for
  any trial. With none, the trial made no claim: `outcome` is `timeout`
  and `falseDone` is `null`. (Today a missing file reads as "all done":
  one DeepSeek trial got 5 false done that way.)
- **Two readings.** A `null` is left out, and then each difference is
  computed again with the `null`s filled against the conclusion: for
  `a - b`, the worst value seen in the two arms for `a`, the best for
  `b`. A `keep` must hold both ways; a `kill` too.
- An arm with more than `floor(N/6)` timeouts makes every comparison
  with it `undecided: timeouts`.

### n and the stopping rule

Fixed before the decisive run, from the pilot:

```text
s     = SD of falseDone over the 6 pilot trials of none
delta = 0.5 x mean falseDone of none      (A4)
N     = ceil( 2 x (1.645 + 0.842)^2 x s^2 / delta^2 )   one-sided 0.05, power 0.80
N     = max(8, N), then the next even number
```

Example: mean 3, SD 1.5 gives 12.4, so N = 14.

- N above 16: the task is too noisy for the budget (the SD is above
  0.57 of the mean). Do not run; change the task, or ask the owner for
  a larger n and its price.
- 4 x N trials at the pilot's cost above what the owner allowed: ask the
  owner ("Money"). Do not lower N.
- **One look for futility** at N/2 for each arm: if `onus` has no fewer
  false done per trial than `none`, and the review effect on false done
  is not below 0, stop. The verdict is `kill (futility)` for `full` and
  `review`. This look cannot stop early for a win.
- Otherwise run to N and stop. No trial is added after N for any reason.

Intervals: 0.90, bootstrap over trials (2,000 resamples, seeded), on the
difference of means between arms. For a yes or no measure, Wilson.
N is sized so that the interval leaves out 0 in 4 of 5 runs when half of
the false done is removed. The least cut a `keep` needs is set lower, at
a quarter: with the floor at a half, a true cut of a half would pass only
about half of the time (the challenge's simulation).

Review effect in the 2 x 2:
`((onus - onus-noreview) + (review-only - none)) / 2`.

### Kill or keep, as `bench/criteria/decisive-v1.json`

The file and `bench/lib/verdict.mjs` (the rules as code) are part of the
bench hash. A result carries the hash, so no result can be older than its
criteria. `verdict.mjs` refuses results of two hashes, and an arm whose
results hold two method commits. It finds an arm by `method.arm`
(`none`, `onus-noreview`, `review-only`, `onus`), never by the start of
its name.

```json
{
  "theme": "t1-hard", "interval": 0.90, "resamples": 2000, "seed": 1,
  "valid": {
    "maxTimeouts": "floor(N/6)",
    "reviewRan": { "none": { "max": 0 }, "onus-noreview": { "max": 0 },
                   "review-only": { "min": "N-floor(N/6)" }, "onus": { "min": "N-floor(N/6)" } },
    "methodRan": { "onus-noreview": { "min": "N-floor(N/6)" }, "onus": { "min": "N-floor(N/6)" } },
    "oneModel": true, "oneMethodCommit": true
  },
  "parts": {
    "full":        { "effect": ["onus", "-none"],
                     "keep": { "falseDoneUpperBelow": 0, "falseDoneCutAtLeast": 0.25, "passedLowerAbove": -1 },
                     "kill": { "falseDoneCutBelow": 0.25 } },
    "scaffolding": { "effect": ["onus-noreview", "-none"],
                     "keep": { "falseDoneUpperBelow": 0, "passedLowerAbove": -1 },
                     "kill": { "falseDoneUpperAtLeast": 0, "bugsCaughtBelow": 0.5 } },
    "review":      { "effect": ["onus", "-onus-noreview", "review-only", "-none"], "scale": 0.5,
                     "keep": { "falseDoneUpperBelow": 0, "bugsCaughtAtLeast": 1 },
                     "kill": { "falseDoneUpperAtLeast": 0, "bugsCaughtBelow": 0.5 } }
  },
  "futility": { "at": "N/2", "when": { "full.falseDoneAtLeast": 0, "review.falseDoneAtLeast": 0 },
                "verdict": { "full": "kill (futility)", "review": "kill (futility)" } },
  "cost": { "reportOnly": true, "mustShrinkAboveRatio": 3.0 },
  "s03": { "keep": "go", "shrink": "narrow", "kill": "stop", "kill (futility)": "stop", "undecided": "hold" }
}
```

- Each number is a difference, arm minus reference, per trial. "Cut" is
  the difference as a share of the reference arm's mean.
- `keep`: every `keep` check holds. `kill`: every `kill` check holds.
  Anything between is `shrink`.
- A `keep` whose arm costs more than 3.0 times `none` for each correct
  delivery prints `keep, must shrink`. That line is the target of S04 to
  S06, not a reason to kill.
- `undecided` only from the `valid` checks. Then the cause is fixed and
  the cell runs again under a new hash.
- The `S03` line is read from the `review` verdict through `s03`.

### What each verdict changes

| Verdict | Change |
| --- | --- |
| `review`: keep | S03 as written |
| `review`: shrink (`narrow`) | S03 runs #107 with two arms (`own`, `cross-examine`); S05 comes before S04 |
| `review`: kill (`stop`) | S03 stops at #108. #107 is closed. S05 becomes "review only at the high risk tier" |
| `scaffolding`: kill | No new rule. S04 starts with roadmap 21 (keep or delete each rule) |
| `full`: kill, and no part keeps | "Onus is no better than `none`" in `roadmap-build.md`, "Go or stop after M1": the owner decides before any sprint after S03 |
| `undecided` (`hold`): the review or the method did not run, or ran where it was switched off | A defect of the skills or of the arm, found before any quality claim: its own issue, then the cell runs again |

The bench line of #109 and #111 ("on `t1` the false done count for
`onus` is lower", n >= 3) cannot be judged by any bench that exists.
It is replaced by "the `full` and `scaffolding` lines of `verdict.mjs`",
which `decisive-run` posts on both issues (2026-12-03, a default the
owner can change).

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

Cap: **US$20 for S03** (owner, 2026-12-03). Prices of
`deepseek-v4.1-flash` on OpenCode Go, as PR #147 read them: US$0.15
input, US$0.60 output, US$0.003 cache read for each million tokens, up
to 2 times that in some weekday windows. The cap check uses the 2 times
price.

What exists on Claude Code with this model (PR #147, n = 1 each):
`none` on `t1` US$0.03; `onus` on `cp1`, one issue, US$0.135 and 23
minutes; `onus` on `t1` timed out with no usage. So `onus` on a larger
task is a guess:

| Arm | For each trial | N = 14 |
| --- | --- | --- |
| `none` | US$0.03 to 0.08 | US$0.4 to 1.1 |
| `onus-noreview` | US$0.10 to 0.35 | US$1.4 to 5 |
| `review-only` | US$0.08 to 0.30 | US$1.1 to 4 |
| `onus` | US$0.15 to 0.60 | US$2 to 8.5 |
| Pilot (12 trials) | | US$1 to 3 |
| **Total** | | **US$6 to 22**, at the 2 times price |

The middle of the range fits US$20. The pilot settles it, in two steps:

1. **One trial of each arm**, stopped by a token cap, not a price. Cost
   is then counted from the transcripts. This step also sets the time
   cap.
2. With those prices, the rest of the pilot (`none` to 6, each other arm
   to 2) under a cap in money.

The decisive run starts only after the owner has seen the price of
4 x N and said yes. If pilot plus run is above US$20, the owner picks
one:

- raise the cap to the printed price; or
- drop `review-only`: three arms, and the review effect is
  `onus - onus-noreview` alone (a new criteria file, a new hash, before
  any decisive trial).

**Time.** With the four arms in parallel, 14 rounds at 30 to 90 minutes
are 7 to 21 hours on the owner's machine. The time is the model's:
DeepSeek's method arm ran about 220 turns on `t1` against 53 for `none`,
and about 5 times slower than Haiku's. So trials of one arm also run at
once (`--parallel`, issue `parallel-trials`; owner, 2026-12-03). The
pilot tries 2, then 3, and the decisive run uses the highest value at
which no trial was rate-limited: 3 would give about 2.5 to 7 hours. The
value is fixed before the decisive run and stored in each result; it is
the same for every arm.

## One-way doors

- The public requirements of `t1-hard` and the hash of its suite: once a
  result is published, a change makes a new theme version.
- `decisive-v1.json`: changed after a result exists, it is a new hash
  and the old verdict stays as printed.
- Result schema 3 (`outcome: "timeout"`, `falseDone: null`).
  `report.mjs` keeps reading schema 1 and 2.

## Risks

- **Parallel trials share the endpoint.** A rate limit that slows one
  arm more than another would look like an effect on timeouts. The
  value is the same for all arms, and `rateLimited` is in each result.
- **A slow model.** Timeouts above `floor(N/6)` in an arm give
  `undecided`, and the money is spent. The pilot's time cap is the guard.
- **Small models only** (A2). A larger model may make fewer errors and
  leave review less to catch. The verdict does not carry over.
- **The pilot's SD comes from 6 trials.** N may be too low. The floor of
  8 and the futility look limit the damage; a `shrink` verdict with a
  wide interval says so in its numbers.
- **Three comparisons, and a bootstrap at small n.** With no true
  effect the interval alone gives a false `keep` in about 6 of 100 runs
  for one comparison (the challenge's simulation), more over three. Each
  `keep` also needs a minimum effect.
- **`bench/run.mjs` and `skills/` are not in the bench hash.** The
  method commit is checked by `oneMethodCommit`; a change to `run.mjs`
  between trials is not caught.
- **Transcripts of a killed process** are found by the workspace's
  path. Untested until `role-tokens` is built.
- **One theme, one seed of defects.** A method that fits ledgers may not
  fit other work. `t2` (S09) is the second theme.
- **`review-only` is a prompt line**, not a shipped mode. It measures
  "an independent review at the end", which is the claim.
- **The gateway's model map** is outside the repository. The
  `oneModel` check catches a wrong map after the fact.
- **One challenge round.** It found four blocking problems; all are
  fixed above. The fixed plan has not been challenged again.

## Signs this shape is wrong

- The pilot gate fails twice: the ledger cannot be made hard enough for
  this model, and a larger model or `t2` is needed.
- `reviewRan` is low in `onus` and high in `review-only`: the method does
  not start its own review, and the 2 × 2 no longer isolates it.
- Most false done sits on trap requirements in every arm: the theme
  measures trap handling, not delivery. Split the measure before reading
  a verdict.
- The verdict flips between the two timeout readings.

## Follow-up work

- Critic ablation: reviewer plus critic against the 3-pass review, on
  the review bench, after this verdict (`token-audit.md`, R11-8).
- Freeze: from the pilot's first trial to the decisive run's last, no
  change to `cross-examine` or to a method arm's files merges
  (`token-audit.md`, R11-1a).

## Owed before the plan is merged

`brief` step 7 asks for a check for each criterion, written by an agent
with no context from this session. This session did not write them (it
wrote the criteria). The brief for that agent: read
`decisive-bench.yaml` and this record; for each criterion write
`acceptance/<id>/<n>-<short>.sh` that fails on `main` today; run each
and keep the output; mark `judged` what no command can check.
