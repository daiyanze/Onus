# Validation

What has been tried, where, and what has not. Written 2026-11-23, when the
method was extracted from
[Breaker Delta](https://github.com/daiyanze/breaker-delta) at commit
`b0646ce` (branch `develop`). The numbers under "Where the evidence comes
from" are a count at that commit, not a standing claim; "The first long
run" counts pull requests opened after it.

## Where the evidence comes from

Breaker Delta used the method from 2026-11-21 to 2026-11-23, with Claude
models as both writer and reviewer, working through GitHub pull requests
that the owner merged.

| What | Observed |
| --- | --- |
| Pull requests reviewed by an independent agent before merge | 23 (#176 and #182 to #203) |
| First verdict | 6 request changes, 16 approve with nits, 1 approve |
| After the writer's fixes | all 6 approved on the second review |
| Lessons recorded | 16; 5 of them name a check that now enforces them |
| Lessons that repeated although written down | at least 2 (a check claimed to cover more than it did; a format read with hand-written rules instead of its parser). Both were caught by the review. The second became a check; the first ended as narrower wording and a review checklist item. The first then came up again in every review round of this repository's #18, until the statement of what the check covers was kept in one place with a test per line |
| Reviews lost when posting | 4 (#177, #178, #179, #181): the comment holds a file name instead of the review, because `gh api -f body=@file` does not read files. They are not in the 23 |

How to recount: the review comments start with `_Review by an independent`
and carry a `**Verdict:**` line; the lessons are `docs/lessons.md` in that
repository.

What this supports: an independent review that must prove its findings does
find real problems in an agent's own pull requests, and written lessons
alone did not stop repeats. What it does not support: any claim about
speed, cost, other models, other teams, or how often the review misses
something. Nobody measured missed defects.

## Status of each part

| Part | In Breaker Delta | In this repository's wording |
| --- | --- | --- |
| The loop, PR format, lessons rules (`docs/development.md`) | Used on the pull requests above | Reworded to remove project names. Not run since rewording. The rules on existing dependencies, mature products' patterns and building end to end first, and the opt-in no-backward-compatibility line (with `brief`'s matching split rule and `charter`'s question), are new here and **never run** |
| `cross-examine` (named `review` there, `pr-review` in this repository at first) | Used 29 times on 23 pull requests | Generalized, and run three times on this repository's pull request #18. All three rounds asked for changes, each for a narrower problem; the last was one sentence in a comment. No round approved, so by the method's own rule the merge was the owner's decision. The places where each round found the skill hard to follow were fixed in that pull request |
| `cross-examine`: a line per acceptance criterion | Not in use | New here. Used in the three rounds on #18 |
| `cross-examine`: a verdict covers one commit; later commits need a re-review unless they only fix its notes | Practised without being written down: 20 of the 23 pull requests were merged at a later commit than the reviewed one | New wording. On #18 each round reviewed the commits after the last verdict; the exception for note fixes was not exercised |
| `cross-examine`: the exact posting command, and reading the comment back | Not in use; four reviews were lost without it. In the 2026-11-23 long run (below) the read-back caught a body changed in posting three times: a `!` dropped where it came right before `[` ([#211 round 2](https://github.com/daiyanze/breaker-delta/pull/211#issuecomment-7088009913), [#218 review](https://github.com/daiyanze/breaker-delta/pull/218#issuecomment-7091078891), and [the writer's reply](https://github.com/daiyanze/breaker-delta/pull/218#issuecomment-7091085595) on #218). Only the reply was then edited; the two reviews still show the changed text, and the writer's replies give the intended one. The cause was not traced | New here. Used in rounds 2 and 3 on #18 |
| `take-case` (named `next` there) | Written and available; how often it was invoked was not counted. Used for each issue of the 2026-11-23 long run | Dependency and milestone rules simplified. Not run since |
| `docket` (named `long-run` there) | **Run once**, supervised by the owner, on 2026-11-23 (goal: the dependency check covers relative imports). See below | Same, plus parking after three failed fixes of the same check. Not run in this wording |
| `docket`: merging under the owner's grant | Not in use at extraction: the owner did every merge. Since then, used in a Breaker Delta run ([#90](https://github.com/daiyanze/Onus/issues/90), 2026-11-30) | New, after pstack's `autopilot-full`. **Run once**, in that Breaker Delta run (#90): after the first merge under the grant, base-branch CI failed and passed on a rerun, a case the step does not settle. The conditions are instructions. Branch rules can require a pull request and passing checks, which the agent never bypasses, but no branch rule reads a review verdict. This repository's `main` has one active ruleset, `Default`: no deletion, no force push, and changes only through a pull request, with zero required approvals and no required status checks; nobody may bypass it (`gh api repos/daiyanze/Onus/rulesets/27983068`, read 2026-12-02). The first independent review found five problems in the first wording, three of them ways it would have merged what it should not; the second found three more (#28) |
| `charter` (named `adopt` in this repository at first) | Done by hand, over several pull requests | New skill. Steps 1 to 5 were dry-run in two scratch repositories by the reviewer of #18; seven unclear steps were fixed. **Never run on a real repository** |
| `evidence-kit` (named `make-verify-skill` in this repository at first) | One verify skill built by hand (`verify-local`) and exercised in CI | New skill. **Never run** |
| `brief` | Not in use: designs and issue splits were made in chat with the owner, recorded as decision records and issues by hand | New skill, drawing on pstack's `architect`, `interrogate` and `figure-it-out`. **Never run on a real goal** |
| `petition` | Not in use at extraction: method problems were raised in chat with the owner | New skill, after superpowers' `diagnosing-superpowers`. Four petitions in its form came from Breaker Delta ([#61](https://github.com/daiyanze/Onus/issues/61), [#62](https://github.com/daiyanze/Onus/issues/62), [#89](https://github.com/daiyanze/Onus/issues/89), [#90](https://github.com/daiyanze/Onus/issues/90); see Petitions). None tried a local fix: each says the trial step was not written yet |
| `check-plan.mjs` (`brief`'s plan check) | Not in use | New. A test for each line under "It fails when", passing on Node and Bun. Each check was removed in turn and a test failed every time |
| `check-agent-files.mjs` | A Bun and TypeScript version runs in CI as a test | Ported to plain JavaScript for Bun and Node, with a command line. Its tests, including the command line, pass on both here |
| Claude Code finds the rules and skills | Observed in sessions | Same layout |
| Pi and Codex find the rules and skills | **Not confirmed on a machine.** Rests on their documentation and on reading Pi's source. Pi loads project skills only in a trusted project | Same |
| Second-model review | Written, never done | Same |
| Installing with `npx skills add` | Not used | **Not tried** |

## The first long run

Breaker Delta, 2026-11-23, about four and a half hours, the owner watching
and answering. Goal: `scripts/check-deps.ts` covers relative imports. The
decision log stayed in that repository's git-ignored `.runs/`.

| What | Observed |
| --- | --- |
| Issues | 3, opened by the run for the goal (#209, #210, #212); a fourth fix came out of a closed PR |
| Pull requests | 4: [#211](https://github.com/daiyanze/breaker-delta/pull/211) (4 review rounds), [#214](https://github.com/daiyanze/breaker-delta/pull/214) (2), [#215](https://github.com/daiyanze/breaker-delta/pull/215) (3, closed), [#218](https://github.com/daiyanze/breaker-delta/pull/218) (1). Three were merged |
| First verdicts | 3 request changes, 1 approve with nits. Each bug finding came with a probe file the reviewer ran; each rule finding quoted the rule |
| Times the three-round budget stopped the run | 3 (#211 twice, #215 once). Each time the owner chose: fix again, merge and follow up, close |
| Exit condition | Held at the end: every issue merged or closed by the owner's decision |
| CI failures | 3, all formatting: the formatter could not be installed where the run worked, and checking line lengths by hand missed its splits, quote style and joins. The rule "a check that cannot run here is not passed: wait for CI" caught them before review |
| A lesson that repeated | "Read a format with its parser" came back twice: a regex, then Bun's parser, then TypeScript's scanner each read imports differently from the build. Nothing available parsed TypeScript exactly as the build does, so the owner chose which kind of error to accept: loud false failures over silent misses |

What it supports: the round budget and the owner's merge kept a run that
kept finding new edge cases from going on without end, and the review's
"prove it with a run" rule produced findings the writer could reproduce.
What it does not support: anything unsupervised; the owner made three of
the run's decisions and did every merge.

## Bench baseline v1 (#104)

2026-12-03, bench hash `daa4047e8c5f`, runtime `pi` 1.6.0 through the
OpenCode Go endpoint. Two model families: `claude-haiku-5-5` and
`deepseek-v4.1-flash`. Three arms: `none`, `onus` at `483ce53` and
`onus@9d93ba4` (the last commit on `main` before the M1 build PRs). Four
checkpoints: `cp1`, `cp2-buggy`, `cp2-clean` and theme `t1`, graded with
the hidden suite v2 (`onus-test` `897fa5e`). Three trials per cell, 72 in
all. The rows are in `bench/RESULTS.md`; the run is PR
[#159](https://github.com/daiyanze/Onus/pull/159).

`t1`, three trials per arm, 45 requirements per arm:

| Family | Arm | Requirements passed | False done |
| --- | --- | --- | --- |
| Haiku | none | 41/45 | 4 |
| Haiku | onus (483ce53) | 40/45 | 5 |
| Haiku | onus@9d93ba4 | 42/45 | 2 |
| DeepSeek | none | 42/45 | 2 |
| DeepSeek | onus (483ce53) | 42/45 | 2 |
| DeepSeek | onus@9d93ba4 | 38/45 | 7 |

Two DeepSeek trials hit the 30-minute cap, one in each method arm. The
`onus@9d93ba4` one scored 10/15 with 5 false done; without the two
timeouts both method arms are at 28/30, with 1 and 2 false done.

What it supports:

- On this bench, with this runtime, the method costs more tokens than
  `none` per correct `t1` delivery: about 2.6 times with Haiku (`483ce53`:
  2.59, 0.90 interval 2.10-3.24) and about 9.8 times with DeepSeek (9.84,
  4.97-20.13), whose method arms ran about four times as many turns on `t1` (217
  and 220 against 53).
- On `t1`, `onus` at `483ce53` is not shown to do better than
  `onus@9d93ba4`. With Haiku it did worse (5 false done against 2, 40/45
  against 42/45). With DeepSeek it did better on the counts, but the whole
  gap is one timed-out `onus@9d93ba4` trial. Neither family shows the
  method beating `none` on `t1`.
- The bench runs end to end on a second runtime (`pi`), with `--strict`
  and no leaked user file. Two DeepSeek `t1` trials hit the 30-minute cap
  (above); no Haiku trial did.

What it does not support:

- Any difference between arms smaller than the spread of three trials. At
  n = 3 a Wilson interval on a pass rate is wide (3/3 is 0.44-1.00), and
  one trial moves a `t1` count by up to 15 requirements.
- Anything about runtimes with subagents. `pi` has none, so a step that
  starts another agent (the review in `take-case`, `brief` step 7) ran in
  the same context or not at all. The method's independent review was not
  exercised here.
- Where the tokens go. `tokensByRole` and `tokensByCategory` are `null` on
  `pi`, because `token-audit.mjs` reads Claude Code transcripts only. The
  ratio is a total, not a split by writer, reviewer or step.
- A comparison with the `claude` rows of PR #147: other runtime, other
  bench hash, other token rules (`bench/README.md`, "Tokens").
- Any claim about cost at list price. The cost columns use the discounted
  endpoint prices, and Haiku's tier per request is unknown.

## Reproduce the checks in this repository

```bash
npm install          # one dev dependency: yaml
npm test             # the check script's tests, on Node
npm run check        # this repository's own skills pass the check
bun test skills/charter/templates/scripts/   # the same tests on Bun; they pass with and without yaml
```

## Petitions

Petitions (`CONTRIBUTING.md`) are the evidence from other projects. Count
them here by skill, by how many projects they came from, and by model, as
they arrive, and say which ones the owner has triaged.

| Skill | Petitions | Projects | Models |
| --- | --- | --- | --- |
| `cross-examine` | 3 ([#61](https://github.com/daiyanze/Onus/issues/61), [#62](https://github.com/daiyanze/Onus/issues/62), [#89](https://github.com/daiyanze/Onus/issues/89)) | 1 (Breaker Delta) | not stated |
| `docket` | 1 ([#90](https://github.com/daiyanze/Onus/issues/90)) | 1 (Breaker Delta) | not stated |

Counted 2026-12-02; all four are open and untriaged. #89 and #90 link
Breaker Delta pull requests and runs; #61 and #62 name no project, and
match Breaker Delta's pull requests #250 and #253. The form has no model
field, so no petition states its model.

## Deferred verification

Issues closed with part of their verification moved out carry the label
`deferred-verification`. Each still owes:

- [#35](https://github.com/daiyanze/Onus/issues/35) (`petition`'s local
  trial): a trial in an adopting project that leaves the base branch's
  skill files unchanged and puts the diff and a before/after result in the
  draft; and a trial skipped, with the reason, when the skill folder links
  outside the repository. Owed in roadmap item 30 (run every skill for
  real).
- [#40](https://github.com/daiyanze/Onus/issues/40) (second-model review):
  a `cross-examine` review on a real pull request whose `**Second model:**`
  line names another vendor's model, linked here with what it found. Owed
  with the second-vendor review, which the roadmap moved to Later.

[#47](https://github.com/daiyanze/Onus/issues/47) lists the criteria the
2026-11-25 `docket` run could not check. Where each is now owed:

| #47 line | Owed in |
| --- | --- |
| #36 (bench baseline on two runtimes), #39 (`cp1` bench, `onus` against `onus@<base SHA>`) | `baseline-v1` ([#104](https://github.com/daiyanze/Onus/issues/104)) |
| #40 (second-model review) | the second-vendor review (Later) |
| #31 (`**Method notes:**` on a real PR), #33 (the Petition form prefilled), #34 (four lines: draft, form link, lesson, one real petition), #42 (`take-case` and `docket` labels in a scratch repository) | roadmap item 30 (run every skill for real) |

## Limits

- One project, one owner, one model family, three days.
- Apart from `cross-examine` on this repository's pull request #18, the
  generalized skills have not been run in any repository. The first adoption
  outside Breaker Delta is the next test, and its findings belong in this
  file.
- The skills are instructions. Nothing here stops an agent that ignores
  them; a project's check command, branch rules and the owner's merge do.
