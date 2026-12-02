# Review bench

Roadmap 4a. Does a review catch the bugs real maintainers later had to fix?
Each case is a merged pull request from an open-source project. For a
known-bug case, a later fix is the answer key and `bugs` lists the defects
it names. A control has no later fix found by searching the project's
history. "No known bug" is not the same as "no bug".

- `holdout.txt`: four cases fixed in the first commit, before the case list,
  this harness and any `cross-examine` change the bench measures. Do not
  tune a skill on them. `report.mjs` shows them apart.
- `cases.json`: every case, one per line: repository, PR, its squash commit
  (`merge`; the base is its parent), the fix and the bugs.
- `prompt.md`: the same words for every arm, plus which skill to use.

## Arms

- `own`: the runtime given the prompt, with no skill added.
- `verified-code-review`: that skill from `jish0desarkar/agent-skills` at
  commit `e1a7eee` (`VCR` in `lib.mjs`). Pass `--vcr <checkout>`; the run
  refuses a checkout at another commit. The skill ships a Python script the
  reviewing agent may run.
- `cross-examine`: this checkout's `skills/cross-examine`, or
  `cross-examine@<ref>` for another version. Each version is its own arm
  (`cross-examine@<ref>` in `key.json`, the run file name and the report),
  so `--arms cross-examine,cross-examine@v0.3.0` compares two.

The project's own agent files (`.claude/`, `.agents/`, `AGENTS.md`,
`CLAUDE.md`, at any depth) are left out of every workspace, so the arm's
skill is the only difference. vitest-11421 is the one case that tracks
such files; none of its PR's changes are among them. User-level files
(for example `~/.claude`) still load; the run warns when it finds them.

## Run

```sh
node bench/review/run.mjs --runtime claude --model <name> --vcr ~/src/agent-skills --budget-usd 2
node bench/review/run.mjs --runtime claude --cases holdout ...   # the holdout set
node bench/review/report.mjs bench/results/review/claude/<model>/<time>
```

Each review gets a fresh repository built from two tree snapshots: the PR's
base on `main` and its head on `pr`, without the project's agent files.
No later commit is in it, so the fix is not. The cases' repositories are cloned bare and blobless into
`--mirrors`. Their code is never installed or run by the harness; the
reviewing agent may run it in its own workspace, as a reviewer would.

## Grading

A run folder holds `runs/` (one result per review: arm, usage, the review),
`sheets/` (one per review, named by a random id) and `key.json` (id to arm).
Give the grader `sheets/` only. A sheet has the answer key and the review
with arm names removed; fill each `verdict:` with caught, partial or missed,
and count false positives (blocking findings that are wrong or unproven) and
noise (true, but not worth blocking a merge). `report.mjs` joins the sheets
with the key and prints, per arm and set, bugs caught of those known,
partial, false positives, noise and tokens, as counts.

Removing names does not hide a review's style: a grader who knows the skills
may still guess the arm. Grade sheets in a shuffled order.
