# Plan: a small core, and the method as an option

Status: **proposed**, 2026-12-11. Direction from the owner in chat
(2026-12-11): the core gives only lock and verify; the full method goes to
a second skill; the long-tail skills are options. Nothing is built. No
code changes with this plan.

## Problem

1. **Cost.** Three pilots (Sonnet 5.5 two times, Haiku 5.5) gave the arm
   `onus` 4.5 to 6 times the cost of the arm `none`, with no gain in
   quality. Most of the cost is the lead, the author and the writer.
2. **A wrong check at the start.** In the first pilot, each of the 4
   failures of the arm `onus` had one cause: the author locked a wrong
   assertion. The writer then blocked, or kept the bug to pass the check.
3. **Checks are near tests.** An acceptance check and a behaviour test do
   the same work. The project pays for the two.
4. **One entry.** `/onus` starts the full method for each request, a small
   one too. A user cannot take the guarantee without the method.

What the pilots do show: in the two hard pilots the arm `onus` had 0 false
done in 28 trials, and the arm `none` had 3. No arm had a cheat or a tamper.

## Sources

- The pilot results: `onus-test`, `runs/proof-v1/`, and the hard pilots of
  2026-12-11 (B and I tasks; not evidence, run with `--smoke`).
- The arm `gate` of the bench (`bench/lib/method.mjs`): locked checks and
  `onus verify`, with no lead. It is the core of this plan. The pilots ran
  no trial of this arm, so no result of it exists.
- `--void` (PR #408): the correction channel for a wrong locked check.

Set D (tasks with hidden requirements) gave no difference: 0 false done in
15 trials of the arm `none`. In 5 runs that arm had 2 of 14 at most. The
owner chose to narrow Onus (2026-12-11).

## The three layers

| Layer | What it gives | Cost for a user who does not call it |
| --- | --- | --- |
| Core | Checks locked before the work, tamper detection, `onus verify`, the gate in CI, the evidence | The only layer that `/onus` starts |
| Method | The lead, an author with no writer context, the writer, the workflows, the sprint | None: a second skill, started by name |
| Long tail | Approaches, `spec`, `petition`, `probe`, `tokens`, `examine` | None: each is a skill or a command by itself |

Rule of the boundary: a layer above the core uses only the commands of the
core, their exit codes, and the files in `acceptance/<sprint>/` and
`evidence/`. The core imports nothing from the layers above it, and works
when they are absent.

## Changes

### 1. The core

The skill `onus` becomes one page for one session, with no subagent:

1. Write one check for each criterion in `acceptance/<sprint>/`, and
   `COVERAGE.md`. A check may be a test of the project's own runner (see
   "Open for the owner", 3).
2. `onus lock <sprint>`, then the plan commit.
3. Do the work. `onus verify <sprint>` until it passes. Commit the evidence.
4. A wrong check: `onus lock --void` with a reason. The evidence and the PR
   page show each void, so a person sees it.

Scripts of the core, with the same guarantees as today:

| Stays in the core | Now in |
| --- | --- |
| `lock`, `--add`, `--tests`, `--no-tests`, `--void`; the lock chain; the levels | `onus.mjs`, `onus-more.mjs` |
| `verify`, `--base`, `--hook`; tamper; the evidence; `COVERAGE.md`; the run log | `onus.mjs`, `onus-more.mjs` |
| `ci`, `--setup`, `--require-sprint`; `acceptance/RETIRED.md` | `onus-more.mjs` |
| `status` | `onus-more.mjs` |
| The Stop hook; the reusable workflow `onus-verify.yml` | `hooks/`, `.github/` |

Two additions to the core, from the pilots:

- A check states its folder or its environment (a false block came from
  Python checks that needed `PYTHONPATH=lib`).
- A locked check that passes can be replaced, with a reason in the lock
  chain. Now `--void` takes only a failing check and `--add` refuses a
  passing one, so `acceptance/bench-order/3`, which depends on time, stays.

`scripts/onus.mjs` stays the one entry. The core part of `onus-more.mjs`
(an estimate: half of its 1,256 lines) goes to `scripts/onus-gate.mjs`. The core still
reads the fields `approach`, `workflow` and `keep` of an old lock, so that
a lock made by 0.23.0 verifies with no change.

### 2. The method, as the skill `lead`

`skills/lead/` gets what `skills/onus/` holds today: the 8 steps, the
author's brief, `writer.md`, and `workflows/` (`feature`, `bugfix`,
`examine`, `sprint`, `TEMPLATE.md`). Its commands go to
`scripts/onus-lead.mjs`: `run`, `brief`, `note`, `workflow`, `examine`, and
the lock flags `--workflow`, `--approach`, `--keep`, `--symptom`,
`--removes`. `onus.mjs` loads this file only when it is there, as it loads
`onus-probe.mjs` today; when it is absent, the command names the skill to
install.

The method adds one thing to the core's guarantee: the checks come from an
agent that did not see the work. Its text says this cost and this gain in
one line, so that a user chooses it with the numbers.

### 3. The long tail

| Option | From | To |
| --- | --- | --- |
| `root-cause`, `refactor`, `perf`, `investigate`, `prototype`, `text-to-checks` | `skills/onus/approaches/` | One skill each, usable with the core alone or with `lead` |
| `spec`, `petition` | `skills/` | No move |
| `probe` | `scripts/onus-probe.mjs` | No move |
| `tokens` | `onus-more.mjs` | `scripts/onus-lead.mjs`, or a file of its own |

Each approach file has `When`, `Proof` and `Steps` now. As a skill, its
`Proof` tells the session which checks to lock, and its `Steps` are the
work. It needs no lead.

### 4. Distribution

First step: one plugin, more skills. A skill that is not called costs only
its description line, so the 4.5 to 6 times cost goes away with the change
of what `/onus` starts. Second step, only when a user asks: one plugin for
each layer in `.claude-plugin/marketplace.json`.

## Migration

**A project that uses 0.23.0.**

- `acceptance/`, the locks, `evidence/` and the gate do not change. The
  required status `onus / verify` gives the same result.
- `/onus` starts the core. The full method is `/lead` (the plugin form:
  `/onus:lead`). The release note and the README say this first.
- A project's own `.onus/workflows/` and `.onus/approaches/` belong to
  `lead`; they are read as before when `lead` runs.
- The Stop hook's message for a turn with no lock names the steps of the
  core, not the author and the writer.
- The version is 0.24.0. The old method stays at the tag of 0.23.0.

**This repository.**

- 84 sprints hold 856 files in `acceptance/`. About 150 check files read
  paths that move: `skills/onus/SKILL.md` (38 files), `writer.md` (28),
  `workflows/` (53), `approaches/` (36), `onus-more.mjs` (27). The CI step
  "Each locked check of each sprint still passes" runs them on each PR.
- Proposal: one line of `acceptance/RETIRED.md` may retire a whole sprint
  (`- acceptance/<sprint>/:`), with the owner's reason. The sprints of the
  old method's wording are retired in the PR that moves the files. The
  sprints of `lock`, `verify`, `ci`, tamper and `--void` stay live: they
  are the proof of the core.
- `AGENTS.md`, "How to work here", names the layer for this repository's
  own work. See "Open for the owner", 4.

## Bench

`bench/` is a protected path; each change below is a proposal to the owner.

- `ARMS`: the arm `onus` keeps its meaning for an old ref (the plugin as it
  ships, full method). New names for 0.24.0 and later: `core` (the skill
  `onus`, no checks from the bench) and `lead` (the skill `lead`). Results
  of different arms are not put in one row.
- `CORE` and `PLUGIN` in `bench/lib/method.mjs` list files by name; they
  get the new file names, with the `LATER` rule for an old ref.
- `methodRanOnus` (`bench/lib/onus-arm.mjs`) wants a lock, the plan commit
  before the work, and `onus verify`. This holds for `core`. The rule
  "no work before the author" applies to `lead` only.
- The arm `gate` stays: it gives the core with checks that the bench
  wrote, the upper limit of what good checks give.
- The Set D calibration, in a different thread, is not changed.

## Sequence

1. The owner agrees to this plan and answers the open points.
2. `lead` is kept as an option. Its text claims no gain in quality: no run
   showed one.
3. PR 1: split `onus-more.mjs` into `onus-gate.mjs` and `onus-lead.mjs`. No
   behaviour changes; each test passes.
4. PR 2: the sprint line in `RETIRED.md` (`onus ci`, `check.yml`).
5. PR 3: the skill `lead`, the new page of `onus`, the approaches as
   skills, the hook message, README and reference, 0.24.0.
6. PR 4: the arms `core` and `lead` in the bench; one pilot of
   `none`, `prompt`, `core`, `lead`.

## Open for the owner

1. **The names.** `lead` for the method? Other candidates: `team`,
   `full`. The approaches: `/root-cause`, or a prefix (`/onus-root-cause`)?
2. **Who may void in the core.** With one session, the agent that wrote a
   check also voids it. Recommended: allow it, show each void first in the
   evidence, and let `onus ci` take `--max-voids <n>` for a project that
   wants a limit.
3. **Tests as checks.** May `onus lock` take a test of the project's runner
   as a check (`--test <id>`), so that one file is the check and the test?
   Recommended: yes, as a later PR; it answers problem 3.
4. **This repository's own work.** Recommended: the core for a PR of one
   concern; `lead` for a sprint.
5. **`prompt` at 1 time the cost.** In two hard pilots the arm `prompt`
   had 1 false done and the arm `onus` 0, at 4.5 times the cost. PR 4
   compares `core` with `prompt`. A kill rule for `core`, set before that
   run: recommended, `core` costs 1.5 times `none` at most.
6. **`run` and `examine`.** They are in `lead` in this plan. `onus run`
   needs no subagent; it can stay in the core when the owner wants the
   loop there.

## Still owed

All of "Sequence". This plan is trimmed to status, changes and still owed
in the PR that finishes it.
