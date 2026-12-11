# AGENTS.md

Guide for any agent (or human) working in this repository. Keep it short and
true. If code and this file disagree, fix one of them in the same PR.

## What this is

Onus is proof of done for coding agents: the agent cannot say "done"; a
script runs each acceptance check and writes the evidence. It ships as
three Agent Skills under `skills/` (`onus`, `spec`, `petition`), one
script, `scripts/onus.mjs` (`lock`, `verify`, `run`), with the gate and the
additions beside it in `scripts/onus-more.mjs`, the setup of each clean
copy and `onus probe` in `scripts/onus-probe.mjs`, the commands above the
core (`examine`, `tokens`, `brief`) in `scripts/onus-lead.mjs`, a Stop hook
in `hooks/`,
and the reusable workflow `.github/workflows/onus-verify.yml`. The plan is
`docs/plans/assurance-layer.md`. The skills of the old method were removed
on 2026-12-08; they are in the git history.

## Commands

```sh
npm install --ignore-scripts      # or: bun install
npm run check                     # must pass before any PR: the skills' form and the version
npm test                          # the tests of the scripts
npm run test:bench                # the bench harness with a fake runtime
node scripts/onus.mjs ci --base origin/<base>   # what the gate will say
node scripts/onus.mjs ci --base origin/<base> --setup 'ln -s "$ONUS_ROOT/node_modules" node_modules'   # onus ci --setup: the packages in each clean copy
node scripts/onus.mjs probe --base origin/<base>   # onus probe, not the gate: the files that no check depends on; add --blocks for the paragraphs
```

## Protected paths

`.github/`, `.claude-plugin/`, `package.json`, `scripts/check-agent-files.mjs`,
`scripts/check-version.mjs`, `bench/`, `AGENTS.md`, `CLAUDE.md`. These hold
this repository's gate and its distribution. You may propose changes; the
owner merges them, except on a sprint branch (below).

## Sprint branches

A sprint is a milestone (`A1`, `A2`, ...). The PRs of its issues use
`sprint/<milestone>` as their base, not `main`.

- Cut `sprint/<milestone>` from `main`, or from the last sprint branch
  while that sprint's PR to `main` is still open.
- The agent may merge its own PRs into the sprint branch when each status
  is green, protected paths included.
- `main` changes only when the owner merges the sprint's PR. Its body is
  the sprint note, `notes/<milestone>.md` (`skills/onus/workflows/sprint.md`).
  It lists every protected file the sprint changed, with one line of reason.

## How to work here

Work goes through `/onus` (`skills/onus/SKILL.md`): a subagent with no
writer context writes the checks in `acceptance/<sprint>/`; `onus lock`;
the plan commit; the work; `onus verify`; the evidence in the PR. The main
session is the lead: it holds paths and result lines. A writer subagent,
with `skills/onus/writer.md` as its brief, builds and opens the PR.

1. Issues labelled `owner:agent-ok` are the agent's to do; `owner:human`
   and `owner:human+agent` need the owner. Never push to `main` or to a
   sprint branch directly.
2. Run the check, the tests and `onus ci` before pushing.
3. One concern per PR. The PR body has the result line of `onus verify`,
   each choice with its reason, and a "Friction" part for what the core
   made hard.
4. A change to a skill's wording is a change to every project that uses
   it: say in the PR what an adopting project will notice.
5. Documents are in English, in ASD-STE100 style, and short.
