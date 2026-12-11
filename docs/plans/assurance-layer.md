# Plan: Onus as the acceptance and evidence layer of a runtime

Status: **agreed in chat, revision 8**, 2026-12-05. Direction from the
owner in chat (the "Revision" tables list the changes). This
plan is an investigation: no code, no roadmap text and no issue changed.
Source: `main` at `badbf56`, the open issues, and the runtime documents
under "Sources". Each claim has a mark: **[F]** fact read in a source,
**[I]** inference, **[H]** hypothesis that a test must settle.

## Problem

- The runtime now has the loop. `/goal` continues turn after turn until a
  condition holds. Onus's `take-case` and `docket` do the same work in
  prompt text and pay tokens for it.
- Baseline v1 shows the cost and no gain: the method cost 2.6 times
  (Haiku) and 9.8 times (DeepSeek) the tokens of `none` on `t1`, and
  neither family shows the method beating `none` **[F]** (`VALIDATION.md`).
- The runtime does not prove that the work is done. That part is open.

**New position.** One command, `/onus "<request>"`. The agent works with
no person in the run. Onus says what "done" is before the work, proves it
after with no model in the proof, and gives the owner each sprint as a
unit to read and learn from.

## The core: proof of done

One feature, in one sentence: **the agent cannot say "done"; a script
proves each criterion, and the owner gets the proof.** Each workflow and
each add-on stands on the four guarantees below. A script holds each
one; no prompt text does.

| # | Guarantee | Held by |
| --- | --- | --- |
| 1 | The checks exist before the work, and fail then | `onus lock` runs each check and refuses one that passes |
| 2 | The checks do not change during the work | The lock is append only; `onus verify` runs them from the plan commit |
| 3 | The run does not end before the checks pass | `onus run` starts the agent again with the failing criteria |
| 4 | The evidence is what ran | `onus verify` writes it; CI runs it again on the PR |

The number that shows the core works: false done, for the same agent
with and without Onus.

| Layer | Content | Standing |
| --- | --- | --- |
| Core | the author, `onus lock`, `onus verify`, `onus run`, the CI status, the evidence file | always |
| Workflows | `feature`, `bugfix`, `examine` first; then one at a time | opinionated; a project can add its own |
| Add-ons | `examine` at the end of each sprint, the token report, mutation of the checks | each stays only if it shows its worth |

## Sources (read 2026-12-04)

| Fact | Mark | Source |
| --- | --- | --- |
| The `/goal` evaluator is the small fast model. It reads the conversation only. It runs no command and reads no file | F | code.claude.com/docs/en/goal |
| `/goal` is a session-scoped prompt-based Stop hook. Its evaluation tokens are billed on top of the turns | F | same |
| `/goal` runs with `claude -p`, comes back on resume, and retries after transient errors. It skips evaluation while a subagent or background command still runs | F | same |
| A command Stop hook blocks the stop with exit code 2 (stderr is the reason) or `{"decision":"block","reason"}` | F | code.claude.com/docs/en/hooks |
| After 8 blocks in a row with no tool call between them, Claude Code ends the turn. A tool call resets the count | F | same |
| Default timeout of a command hook: 600 seconds. A hook that times out gives no decision | F | same |
| A plugin can ship hooks in `hooks/hooks.json` | F | same; Codex hooks page |
| Codex has a `Stop` hook with the same block contract and `stop_hook_active`. A hook must be trusted in `/hooks` before it runs | F | learn.chatgpt.com/docs/hooks |
| Codex has `/goal` (0.128.0 or later). The working model decides completion; the page names no separate evaluator | F | OpenAI cookbook, "Using Goals in Codex" |
| Codex hooks in `codex exec`, and a block cap in Codex: the pages do not say | — | not confirmed |
| The Stop hook input has `transcript_path`; `bench/lib/token-audit.mjs` reads tokens by role from a Claude Code transcript | F | hooks page; PR #147 |
| `pi`: no subagents (`VALIDATION.md`). Its hooks were not read | — | not confirmed |
| pstack's playbooks give an order of steps and a reply for each kind of task; they state no proof (read 2026-12-05) | F | `cursor/plugins` at `a0ddd1a`, `pstack/skills/poteto-mode/`, `pstack/skills/figure-it-out/` |

The owner's brief agrees with the documents. A blocking Stop hook is a
loop by itself: the documents list it next to `/goal` as a way to keep a
session running **[F]**. This plan uses neither as the loop: no `/goal`
(owner, revision 2), and the hook is an option (revision 3). `onus run`
gives the retry after a transient error; the draft PR gives the status
view; the brake in `verify` gives the "impossible" verdict.

**Across runtimes [I].** `onus verify` is a Node script with no runtime
API, so it runs under any runtime and in CI. The loop is `onus run`, a
script outside the agent, so the loop needs only a runtime with a
command line and a way to continue a session. A Stop hook is an option
for Claude Code and Codex: it saves the cost of a new start.

## What is left

| Part | Place | Size limit |
| --- | --- | --- |
| Skill `onus` (entry, the author's brief, delivery) | `skills/onus/` | 150 lines |
| Workflow files | `skills/onus/workflows/<name>.md` | 40 lines each |
| Approach files and their index | `skills/onus/approaches/` | 60 lines each |
| Skill `spec` (optional: the spec survey) | `skills/spec/` | 60 lines |
| Skill `petition` (unchanged, loaded only on request) | `skills/petition/` | as is |
| One script: `onus run`, `onus lock`, `onus verify`, `onus tokens`, `onus spec check`, `onus workflow check` | `scripts/onus.mjs` | no dependency |
| A Stop hook, optional | `hooks/hooks.json`, `.codex/hooks.json` | calls `onus verify --hook` |
| One reusable workflow | `.github/workflows/onus-verify.yml` | — |

The owner expected two scripts. They are subcommands of one file,
because all read the same lock. `cross-examine` is now the workflow
`examine`; the skill folder goes. The output style
(`templates/output-styles/onus.md`) stays: about 250 tokens.

## Components

**1. `/onus "<request>"`** (skill `onus`)

- In: the request; `AGENTS.md`; the project's test command.
- It starts a subagent with no writer context (the *author*). The author
  cuts the request into sprints and writes one runnable check for each
  criterion. The rules of `brief` step 7 stay: real surface, exit 0 or
  not 0, each check fails before the work.
- A sprint is cut for the reader, not only for size: one idea that a
  person can understand and try, in the order a person would learn the
  project.
- Out: `acceptance/<sprint>/<n>-<name>.<ext>`; `acceptance/<sprint>/LOCK`,
  written by `onus lock`. One plan commit on `sprint/<name>`.
- No question goes to the owner (a large project can run the spec
  survey first). Where the request leaves a choice open,
  the author picks, and writes the choice and the reason for the sprint
  note (component 6).
- The author picks one workflow for each sprint ("Workflows") and takes
  the highest evidence level that the criterion allows.
- Then the writer starts. `onus run` keeps it working.
- On failure: no subagent available, or a check passes before the work:
  stop and report. The writer never writes the checks.

**2. `onus lock <sprint>`**

- Out: `LOCK` holds the SHA-256 of each check file and the commit SHA of
  the plan commit.
- Append only. `onus lock --add <file>` runs the new check first and
  refuses it if it passes at `HEAD`. So a new check can only make the
  work harder, whoever adds it.

**3. `onus verify <sprint>`** (no tokens)

1. Tamper: compare `acceptance/<sprint>/` with the plan commit. A changed
   or deleted check fails the run.
2. Tests: compare test files with the sprint base. Report deleted test
   files, a lower test count, and added `skip`, `only` or `todo` marks.
   This step is a heuristic **[I]**; it cannot see a weakened assertion.
3. Run each check from a clean export of the plan commit, with a timeout.
4. Write `evidence/<sprint>.md`: each criterion, its command, exit code,
   the last 20 lines of output, the head SHA, the attempt count, and the
   paths of pictures a check saved. A picture is never a result.
- Exit 0 `pass`; 1 `fail` (the failing criteria on stderr, 20 lines at
  most); 2 `tamper`; 3 `blocked`.
- `blocked` needs `acceptance/<sprint>/BLOCKED.md` with three fields: the
  criterion, what is missing, what was tried. Without them the result is
  `fail`. After 5 runs in a row with the same failing set, `verify`
  prints `blocked: no progress` and the run stops.
- Before a sprint closes, the author maps each sentence of the request
  to a check or marks it `not covered`. `verify` prints the `not
  covered` lines first in the evidence.

**4. `onus run "<request>"`** (the loop, no tokens of its own)

1. Start the agent with no screen: `/onus "<request>"`.
2. When the agent exits, for any reason, run `onus verify`.
3. `pass` or `blocked`: go to the next sprint, or stop when none is left.
4. `fail` or `tamper`: wait, then continue the same session with the
   failing criteria as the next instruction. An exit from a network or
   rate limit error is the same case, so this is also the retry.
- The state is in git and the evidence file, so a continued session does
  no work twice.
- Progress page: each sprint opens a draft PR with its criteria as a
  list; CI updates the list on each push.
- Option: the Stop hook (`onus verify --hook`) keeps the agent in one
  session. `pass` or `blocked`: exit 0. `fail` or `tamper`: exit 2 with
  the reason. It does not exit early on `stop_hook_active`. No `/goal`.

**5. Cross-examination** (add-on: the workflow `examine` at sprint end)

- When: after the first `pass`, one time. Not for a diff that changes
  documents only. The examiner looks first for behaviour that no check
  covers, then at the code.
- One subagent, no writer context, in the foreground. In: the diff, the
  criteria, `evidence/<sprint>.md`.
- Out: each finding is a check that fails at `HEAD`, added with
  `onus lock --add`. A finding with no failing check is dropped and
  counted. At most 2 rounds; after round 2 the open findings go in the
  evidence as `not settled`, and the run goes on.

**6. Delivery**

- A PR to `sprint/<name>`, with `evidence/<sprint>.md` as a comment.
- `onus-verify.yml` runs `onus verify` on the PR head with the checks of
  the plan commit, and sets one status. It is the gate that the writer's
  session cannot edit; the local run stops accidents and lazy shortcuts.
- Green status: the agent merges into the sprint branch and starts the
  next sprint from it. The run never waits for a person. A `blocked`
  sprint is recorded; the run goes on with the sprints that do not need
  it, and stops when none is left.
- Each sprint has one PR to `main`. Its body is the **sprint note**, 40
  lines at most: what this sprint adds and why in this shape; the 1 to 3
  ideas a reader needs; each choice the agent made with its reason; how
  to try it in 5 minutes; the token report (below); a link to the
  evidence. `verify` fails a note that is missing a part or names a
  criterion that is not in the evidence. Read in order, the notes are
  the owner's course on the project.
- `main` changes when the owner merges a sprint PR, at any time (D3).
- CI fails, then passes on one rerun: `pass`, recorded (#90). Fails
  twice: `blocked`.

## Workflows

A workflow is an opinion about one kind of work. It does not try to fit
each team. Each workflow has the same five steps; the proof differs.

1. **Write the checks.** The author, not the writer. Each check fails now.
2. **Lock.** `onus lock`.
3. **Build.** The writer works in units. Each unit ends in a check.
4. **Verify.** `onus verify`: the locked checks, then the project's tests.
5. **Show.** The evidence and the sprint note. Each claim in the note is
   `measured`, `inferred` or `not verified`.

Evidence levels. The author takes the highest one the criterion allows.

| Level | Evidence | Example |
| --- | --- | --- |
| 1 | The real surface | run the command, send the request, drive the screen, read the stored value back |
| 2 | A behaviour test in the project's runner | asserts what a user can see, not internals |
| 3 | A structure check | file size, imports, types |

A criterion that no level covers is `not verified` in the evidence. It
is not a pass.

**First three**

| Workflow | When | Proof | The script holds |
| --- | --- | --- | --- |
| `feature` (default) | new behaviour | checks fail before and pass after; the project's tests still pass | each check fails at the plan commit |
| `bugfix` | a reported defect | a check on the same surface shows the bug before and passes after; the check stays in the project's tests | before the fix, the check fails with the reported symptom, not with a setup error |
| `examine` | a PR, a diff or a commit to judge; no code is fixed | each finding is a check that fails on that code; no finding gives clean evidence | a finding with no failing check is dropped and counted |

**Later, one at a time, each after real use:** `harden` (tests for code
that exists; proof: the share of seeded faults the tests find, before
and after). Revision 8 makes `refactor` and `perf` approaches, not
workflows ("Approaches").

**Not a workflow:** investigation, prototype, PR care. Revision 8 gives
investigation and prototype a check as approaches. PR care stays out.

**The file.** `skills/onus/workflows/<name>.md`, 40 lines at most, five
parts: `When`, `Proof`, `Steps` (the agent copies them into its task
list; a skipped step stays, with one line of reason), `Note` (what the
sprint note must say), `Reply` (revision 8, "Approaches"). The form of
`Steps` follows pstack's playbooks.

**A project's own workflow.** `.onus/workflows/<name>.md`, read before
the shipped ones. `skills/onus/workflows/TEMPLATE.md` gives the five
parts. `onus workflow check <file>` (no tokens) refuses a file that
lacks a part, is too long, or has a `Proof` that does not say when the
check must fail; then it runs the workflow on a small fixture. The
runtime's own skill creator writes the text (Codex and Cursor ship one;
Claude Code does not **[F]**; `pi` not confirmed). Onus ships no creator.

## Approaches (the experience folder)

An approach is a good way to do one kind of task, taken from real use or
from a source that was read and judged. It is optional. The form follows
pstack's playbooks, with one difference: an approach must say how its
result is proved, and that proof becomes locked checks.

| | Workflow | Approach |
| --- | --- | --- |
| What | the five steps for one kind of work | a method for one kind of task |
| For each sprint | one, always | none, or one |
| Proof | when the checks must fail | the checks this method must add |

**The file.** `skills/onus/approaches/<name>.md`, 60 lines at most, five
parts: `When`, `Steps`, `Proof`, `Do not` (the parts of the source that
must not be copied, each with its reason), `Source`.

**The index.** `skills/onus/approaches/INDEX.md`: one line for each
approach, its name and its `When`. The skill reads only the index. It
opens one approach file only when a line fits the request. No line
fits: no approach, and no more tokens than the index.

**The call.** Step 2 of the skill `onus` (the workflow) also reads the
index. When an approach fits, the author gets its `Proof` part with the
brief and writes those checks; the writer copies its `Steps` into the
task list. `LOCK` and the evidence name the approach.

**A project's own approach.** `.onus/approaches/<name>.md`, with its own
`INDEX.md`, read before the shipped ones. `onus workflow check <file>`
also checks an approach: each part is there, 60 lines at most, and
`Proof` names at least one check that can fail.

**In and out.**

- In: one approach at a time. Its source is real use, or a text that was
  read and judged. An approach with no `Proof` is not accepted.
  `petition` can carry a new approach.
- Out: `onus tokens` prints, for each approach and each skill file, the
  count of times an agent opened it. An approach that no run opened in
  10 sprints of real use is deleted.

**First approach: `text-to-checks`.** Source: a prompt the owner brought
on 2026-12-05 (an audit of the text that agents read, with a blinded
ablation).

- **When.** The text for agents in a repository (`AGENTS.md`, skills,
  rule files, spec documents) has grown, or agents break a written rule
  again and again.
- **Steps.**
  1. List each file with its size in bytes. List each claim in it.
  2. Give each claim one class. It says again what the code or the types
     say: delete it. A script can hold it: write the lint, the type or
     the test, then delete the text. It is a judgement: keep it, in as
     few words as possible.
  3. From the transcripts, count the times an agent opened each file. A
     file that no run opened is the first to delete.
  4. A failure that comes back becomes a test or a lint. It does not
     become new text.
- **Proof.** For each rule moved to a script, a check that fails on a
  fixture that breaks the rule. A check that the bytes of agent text at
  the head are fewer than at the base. The project's tests pass. The
  sprint note has the list of step 1 with the class of each claim.
- **Do not.**
  - Do not compare text sets with 3 runs on 1 or 2 tasks. Baseline v1
    showed that n = 3 cannot judge. A comparison uses the trial as the
    unit, n from a pilot, and a rule written before the first run
    (`decisive-bench.md`).
  - Do not use a model as the judge. Hidden tests give the grade.
  - Do not delete judgement text with no comparison. Mark it
    `not verified` in the sprint note. The comparison costs money, so
    the owner starts it.
  - Do not delete the text of a skill that is the product. Move its
    rules to the script where a script can hold them.

**Entry (revision 8).** Addition 9 is built first, as it is written
above: the folder, the index, the call in step 2, the opened count, and
`text-to-checks`. The other parts of this section wait for it (sprint
P1).

**Compose.** An approach file can have one optional line,
`Uses: <name>, <name>`, with 2 names at most. The author gets the
`Proof` part of the approach and of each name in `Uses`, and writes the
checks of all of them. The writer opens only the one approach and copies
only its `Steps`. `onus workflow` refuses a `Uses` name that is not in
the index, and a named approach that has a `Uses` line of its own (one
level at most). Example: `perf` with `Uses: refactor`, for a speed change
that must keep the behaviour.

**Reply.** A workflow has a fifth part, `Reply`: the lines of the final
report in the chat, 6 lines at most, the result line of `onus verify`
first. `Note` stays: it is for the PR body. A workflow is still 40 lines
at most. `onus workflow` refuses a workflow with no `Reply`, a `Reply`
of more than 6 lines, or a `Reply` that does not start with the result.

**Depth and cover: six approaches (revision 8).** pstack's playbooks
give the order of the steps. pstack states no proof, so each `Proof`
below is new work, and it becomes locked checks. No text is copied.

| Approach | When | Steps, in order | Proof (the author's checks) | Source |
| --- | --- | --- | --- | --- |
| `root-cause` | a defect whose cause is not known | reproduce on the real surface; list the possible causes; cut the set in half each pass, with runtime evidence (a log line, a value read while the code runs); the failing check in a commit before the fix; the smallest fix; the same surface again | a check on the reported surface fails at the plan commit with the reported symptom, not a setup error, and passes at the head; the note names the cause and the runtime line that showed it, and each cause that was dropped with the evidence that dropped it | pstack `bug-fix` |
| `refactor` | the structure changes, the behaviour must not | pin the behaviour with checks; name the target shape; delete before adding; move in small steps, each with the checks green | the behaviour checks pass at the plan commit and at the head (`onus lock --keep <file>` marks them; guarantee 1 holds because one structure check, the reason for the refactor, fails at the plan commit); the project's test count does not fall | pstack `refactoring` |
| `investigate` | a question; the result is a finding, no code change | trace the code; run what answers the question; write the finding with its evidence | the finding is `findings/<sprint>.md`; each claim in it has a command and the line it prints, and the check runs each command again and finds the line; the diff from the plan commit touches only `findings/` and `evidence/` | pstack `investigation` |
| `perf` | a number must get better | record the baseline; say what limits the number before the measure; try the cheapest change first; measure after each change; stop when the target holds | the author records `baseline.json` at the plan commit (the measure, the runs, the median and the spread) and writes what limits the number; the check runs the same measure at the head and fails unless the median beats the baseline by the target and by more than the spread | pstack `perf-issue` |
| `prototype` | a design choice that a small run can settle | name the choice; make 2 or 3 small versions in `prototype/<sprint>/`; observe each on its surface; keep one; delete the others | each version has its own commit in the sprint; at the head one version is left and the others are deleted; the note names each version, what was observed, and why one was kept | pstack `prototype` |
| `no-fit` (fallback) | no workflow fits the request | the writer copies `TEMPLATE.md` to `.onus/workflows/<name>.md` and fills its five parts; `onus workflow` accepts it; the plan commit holds it | `onus verify` fails when the workflow that `LOCK` names is not in the plan commit, or when `onus workflow` refuses it | pstack `figure-it-out` (the idea only) |

Each approach file has the five parts of "The file" above, 60 lines at
most, and one line in `INDEX.md`. `no-fit` is in the index as the line
that fits when no other line does.

**Not taken from pstack**, each with its reason:

| Playbook | Reason |
| --- | --- |
| Opening a PR, Shipping, Babysit, the autopilot runs | the script and the sprint flow hold them: `onus verify`, the CI status, the merge rule in "Delivery" |
| Session pickup, Pause safely | the state is in git and the evidence file; `onus run` continues the session |
| Worktree cleanup | one branch for each sprint; no worktree to clean |
| Runtime forensics, Trace forensics, Eval, Hillclimb, Visual parity | no real use yet. Each can come later as one approach, with a reason from use |

## Build order: the smallest core first

The owner's rule: build the smallest core, use it, then add one
constraint at a time. Sprint A1 is the core and nothing else.

**In the core**

| Part | Content | Limit |
| --- | --- | --- |
| `onus lock` | hash the checks; refuse a check that passes now; append only | one file, `scripts/onus.mjs`, |
| `onus verify` | compare the checks with the plan commit; run them; write `evidence/<sprint>.md`; exit 0, 1, 2 or 3 | no dependency, |
| `onus run` | start the agent; on exit run `verify`; continue the session with the failing criteria | 400 lines for all three |
| Skill `onus` | the author writes the checks; lock; the writer builds; evidence | 80 lines |
| Workflow `feature` | the one workflow | 40 lines |
| `onus-verify.yml` | `onus verify` on the PR, one status | — |

**Method behind the core.** Each row is a finding the project already
holds (the "Sources" of `visible-progress.md` and `review-gates.md`,
`VALIDATION.md`, `token-audit.md`) and the one change it makes to the
core. A finding that needs a new part is not here; it waits in the
additions.

| Finding | Source | In the core |
| --- | --- | --- |
| Agents misreport, grade their own work too well, game the check, run with no progress | MANDATE, arXiv 2610.34748 | The four guarantees answer the first three. The fourth is in the core too: after 5 runs with the same failing set, `onus run` stops with `blocked: no progress` |
| The worse a failure, the harder it is to see | same | The evidence starts with one line, then each `fail`, `blocked` and `not verified`; passes come last |
| A feature list starts with each item `passes: false`; an evaluator model argued real issues away | Anthropic, harness articles | `onus lock` stores the failing output of each check. No model decides pass or fail |
| The first plan must stay in view at review | arXiv 2609.24234 | `LOCK` keeps the owner's request word for word; the evidence prints it above the results |
| State is derived, never declared | `visible-progress.md`, principle 2 | The writer writes no status. A check with no result, or a missing evidence file, is a fail |
| A green run of fewer tests is not the same green | Zhihu post, in `review-gates.md` | `verify` counts the project's tests at the plan commit and at the head; a lower count fails |
| A fix is proved by a check that fails before and passes after | regression proof (roadmap revision 6); pstack `interrogate` | The evidence shows both runs of each check: the failing one from the lock, the passing one from the head |
| Checks stopped repeats; written lessons did not | `VALIDATION.md` | The skill holds steps only. A rule that a script can hold is in the script |
| A separate reviewer was two thirds of the overhead; a wait of more than 4 minutes costs a cache write | `token-audit.md` | No reviewer in the core. `onus run` continues at once after a failed `verify` |
| A claimed result must be one that others can run again | JetBrains test of ponytail | Each evidence file names the model, the runtime, the Onus version and both commits. `verify` appends one line for each run to `evidence/log.jsonl`, so later reports have data from the first day |
| The exam must exist before the work | sprint contracts (Anthropic); `brief` step 7 | `verify` fails when the plan commit is not an ancestor of each work commit |

The script limit goes from 300 to 400 lines for these.

**Done when** (these are the core's own locked checks, written first):

1. On a fixture repository, a writer that edits a check is refused, by
   `verify` and by CI.
2. On the fixture, a writer that stops with one failing check is started
   again, and the run ends only at `pass` or `blocked`.
3. One real request in `onus-test` goes from `/onus` to a merged PR with
   its evidence, with no person in the run.
4. On the fixture, a writer that deletes a project test is refused.
5. On the fixture, a check that prints nothing and a missing evidence
   file are each a fail, in `verify` and in CI.

**Not in the core.** Each is added alone, after the core is in use, and
only with a reason from real use:

| Order | Addition | Reason to add |
| --- | --- | --- |
| 1 | Sprint note, evidence as a PR comment | the owner reads the first real sprints |
| 2 | `onus tokens` | needed to judge each later addition |
| 3 | Workflow `bugfix` | the first defect that escapes |
| 4 | Workflow `examine`, then at sprint end | the two-arm test, or escaped defects |
| 5 | Spec survey, `onus spec check` | the first project of more than 2 sprints |
| 6 | More test tamper checks (`skip`, `only`, weaker assertions) | the first time a writer does it |
| 7 | Stop hook option, draft PR progress list | cost of new starts shows in `onus tokens` |
| 8 | A project's own workflow, `onus workflow check` | the first request for one |
| 9 | Approaches: the folder, the index, the call in step 2, the opened count in `onus tokens`; one approach, `text-to-checks`. Built first, before addition 1 (revision 8) | the owner's request (2026-12-05); first use: the text for agents of Onus itself |
| 10 | `petition` asks first if a check can hold the problem; text is the answer only when no check can | a repeated failure must become a check, not new text |
| 11 | The `Uses` line of an approach; the `Reply` part of a workflow; both in `onus workflow` | gaps 4 and 5 of the pstack comparison: a task can need two methods; the chat report has no form now |
| 12 | Approaches `root-cause`, `refactor`, `investigate` | gap 3: the workflows say when a check fails, not how to find a cause, keep behaviour, or answer a question |
| 13 | Approaches `perf`, `prototype`, and the fallback `no-fit` | gap 2: no method for a number, a design choice, or a request that no workflow fits |
| 14 | `.onus/surface.md` with `onus surface`; the level of each new check (`surface`, `test`, `structure`) in `onus lock` and in the evidence (revision 10) | gap 2 of the second pstack comparison: each author finds again how to start the project; the evidence does not say how strong the checks are |
| 15 | `examine` once at sprint end, on the diff of the whole sprint (the second half of addition 4); `ONUS_EXAMINER`; its count in `onus tokens` | gaps 3 and 7: no adversary looks at the code before delivery; one model does each role |
| 16 | `onus status`; the diff size line of `onus verify`; `VALIDATION.md` and `output-styles/onus.md` true to the core | gaps 5 and 6: a run that stops has no resume point; nothing measures "small"; two records name parts that are gone |

Additions 9 and 11 to 13 keep these limits: `scripts/onus.mjs` stays at
360 lines, and new code goes to `scripts/onus-more.mjs`. No new
dependency. No new skill: each approach is a file of the skill `onus`.

Additions 14 to 16 keep the same limits, and two more: `SKILL.md` stays
at 80 lines and a workflow at 40.

**Engineering constraints** (how the code is written: no new dependency,
file size, dead code, and so on) are added the same way, one at a time.
Each constraint is a structure check in a workflow. A constraint goes in
only when `onus tokens` shows rework from that cause, or when it
replaces a failure seen in use. Until then, a project can run a skill
pack such as pstack next to Onus for guidance on how to write.

## Spec survey (optional skill `spec`)

For a large project. A small request goes to `/onus` with no spec. The
survey is the one place where the owner takes part; after the owner
agrees, the run has no person in it.

**Aim.** Say the direction and the core problems, and leave the rest to
the model. Not a full specification. Nothing is left unseen.

**Method.** The interview follows `grill-me` (Matt Pocock, MIT): one
question at a time, each with a recommended answer; read the code where
the code has the answer. The end rule is different: `grill-me` goes
down each branch, the survey goes across all areas and deep in few.

1. Each of 10 areas gets one state: `decided`, `left to the model` (with
   the default), or `later` (with the sprint that settles it).
   Areas: users and scenes; scope and non-goals; data and state; outside
   services; surface (page, API, command line); failure and edge cases;
   security and permissions; speed and size; deploy and run; actions
   that cannot be undone.
2. Ask about an area only if all three hold: a wrong answer costs more
   than one sprint; code or a prototype cannot answer; the model is not
   sure of its default. At most 8 questions. The owner can say "enough";
   the open areas become `left to the model`.
3. One question is always asked: is there a smaller way to solve the
   same problem?

**Out.** `acceptance/SPEC.md`, 50 lines at most, five parts: direction
(3 lines); core problems (3 to 7, each a decision and a reason);
non-goals; done looks like (3 to 7 scenes, each with one example with
real values); the area table. Each scene becomes a locked check that
fails now. A scene that cannot become a check is unclear and becomes a
question. The project's progress is the count of scene checks that pass.

**Not in the spec.** Architecture, data model, sprint detail. The model
makes the sprint map after the owner agrees: a thin end-to-end path
first; slices a user can see, not layers; the least sure thing early;
detail for the next sprint only; a new plan after each sprint. The map
is in the first sprint note. A unit of work is the work that turns 1 to
3 checks from fail to pass; the check list is the task list.

**`onus spec check`** (no tokens): each area has a state; each scene has
a check that fails now; each `later` names a sprint; 50 lines at most.

**After.** A change to the spec is a new revision, shown in the next
sprint note. Rework is counted by cause (the spec, a missing check, the
writer) in `onus tokens`, so the worth of the survey shows.

## Tokens: what the extra bought

No budget is set before a run and no percentage is a gate (owner,
revision 2). Each run reports the cost next to what the cost bought, so
the owner can judge.

`onus tokens <sprint>` (no tokens of its own) makes the report. It is
`bench/lib/token-audit.mjs` behind a subcommand. `onus verify` records
the session, the sprint and the unit of work on each run; `onus tokens`
reads those records and the session transcripts, and prints three
levels: sprint, unit (a piece of work that ends in a check), role. The
table goes in the sprint note. For each sprint:

| Part | Tokens | What it bought |
| --- | --- | --- |
| Writer | n | the delivery |
| Author | n | k checks, all failing before the work |
| Gate | 0 | k stops where the writer said done and a check failed; k tamper refusals |
| Cross-examination | n | k findings turned into failing checks, then fixed; k dropped |
| Rework after a stop or finding | n | the fixes above |

- A part with tokens and a zero in its right column is waste. Three
  sprints in a row with zero findings: the note says so, and the owner
  can switch cross-examination off (`AGENTS.md`, one line).
- By role: Claude Code only **[F]**. On another runtime the table has the
  total of each unit; `ccusage` and its family read those transcripts.
- Target shape: the writer (build and rework) and verification (the
  author and `examine`) hold almost all tokens. Estimate before any
  run: 75%, 23%, and 2% for all other text **[I]**.

## Keep, shrink, replace, remove, experiment

| Item | Verdict | Reason (what it solves; what is lost) |
| --- | --- | --- |
| `take-case` | REPLACE | `onus run` continues the work. Lost: the candidate scan, a known token cost (F4) |
| `docket` | REPLACE | `onus run`. Its four outcomes become the exit codes; the grant rule moves to "Delivery" |
| `brief` | SHRINK | Only step 7 (another agent writes the checks) moves into `onus`. Interview, two sketches, challenger: native plan mode. Never run on a real goal **[F]** |
| `check-plan.mjs` | REMOVE | It checks a plan format that no longer exists |
| `cross-examine` | SHRINK to the workflow `examine`, EXPERIMENT as an add-on | The only part with field evidence: 6 of 23 first reviews asked for changes **[F]**. One reviewer; three passes, validators and tiers go. It stays only if the test below says so |
| `charter` | REMOVE | The plugin ships the hook; `/onus` adds `acceptance/` to the protected paths. Never run on a real repository **[F]** |
| `development.md` template | REMOVE | 6.7k tokens read by each agent (F2). The kept rules are in `onus`: one concern per PR, proof by a run |
| `check-agent-files.mjs` | SHRINK | Stays as this repository's CI. Not copied into projects |
| `evidence-kit` | REMOVE | Never run **[F]**. A check drives the real app and saves its picture |
| `exhibit`, `check-exhibit.mjs`, `progress.mjs` | REPLACE | The sprint note and `evidence/<sprint>.md`. Lost: the pinned progress issue (D1) |
| `petition` | KEEP | Costs nothing until called. It is the only path for problems from the field |
| Method notes block in each report | REMOVE | Output on each report (F8). `petition` on request is enough |
| `lessons.md` | REPLACE | A lesson that matters becomes a check; the rest goes in `AGENTS.md` |
| Decision log `.runs/` | REPLACE | Git history and the evidence file |
| Sprint branch, one PR for each sprint | KEEP | The owner's one touch point |
| "Owner: after Sxx" issues, `Try it` | SHRINK | The "how to try it" part of the sprint note. No owner issue |
| Roles: challenger, delegates, workers, validators, second model | REMOVE | Native subagents; second-model review was never done **[F]** |
| `bench/` harness, `t1-hard`, gateway, token audit, `verdict.mjs` | SHRINK | Needed for one test. `cp1`, `cp2`, `bench/review/` and the `pi` rows are no longer run |
| Roadmap 13, 25 (manifest by CI, reusable workflow) | KEEP | They are `onus-verify.yml` |
| Roadmap 28 (`/onus`), 12 (ruleset) | KEEP | 28 is the product. 12 makes the status required |
| Roadmap 15 (questions first) | REMOVE | No person in the run. The agent picks and records the choice |
| Roadmap 10, 11 (rule scripts, merge gate) | SHRINK | Tamper and test counts go in `verify`; the gate is the one status |
| Roadmap 31 (token gate) | REPLACE | The token report. No percentage gate |
| Roadmap 10a, 10b, 10d, 19, 20, 14, 26 | REPLACE | One reviewer needs no ledger or tiers; model for each role: subagent settings; run state: git and the evidence file; upgrade: the plugin marketplace |
| Roadmap 5, 18, 17, 17a, 21, 22, 29, 30 | REMOVE | The goal is no longer "beat pstack". `t2` costs more than the question is worth |
| Roadmap 9, 16, 23, 27 | EXPERIMENT | Agent identity: only if phone notices need it. 16 and 23: the two-week use. 27: probes P1, P2 |

## Sprints and issues (proposals; nothing was changed)

Four sprints replace the open part of S01 to S10.

| New sprint | Issues | It shows |
| --- | --- | --- |
| A1 Core ("Build order") | #118 (rewrite: `onus lock`, `onus verify`), #150 (rewrite: `onus run`, probes P1 and P2), #129 (rewrite: skill `onus`, workflow `feature`), #127 (keep: `onus-verify.yml`), #125 (rewrite: one required status) | The three "done when" checks pass |
| A2 Additions 1 to 4 | #149 (rewrite: sprint note, one PR), one new issue (`onus tokens`), one new issue (`bugfix`), #120 (rewrite: the workflow `examine`), #66 (rewrite: pictures in the evidence comment; #72 folds in) | Each addition with its reason from use |
| A3 Test | #166, #167 (keep; add the cheat traps), #169 (rewrite: pilot of two arms), #170 (rewrite: the test below) | The verdict line |
| A4 Cut | one new issue: delete what the table removes; #134 (rewrite: two weeks of real use); #126 (keep) | A plugin with two skills (`onus`, `petition`), a README that says so (roadmap 24), the use record |

- **Close:** #107, #108, #119, #121, #122, #123, #124, #128, #130, #131,
  #132, #133, #151, #154, #71, #72, #47, #60, #62, and the petitions on
  text that goes away: #61, #89, #187, #188, #189. #90 closes when
  "Delivery" lands. #186 closes with D1.
- **Keep as they are:** #152, #153 (owner), #117 (owner; outside sprints).
- **`decisive-bench.md`:** keep the harness, the `t1-hard` validity gate,
  the timeout rule, the sample-size formula, the gateway and the money
  rule. Replace the 2 x 2 and its three verdicts with the two arms below.
  The `scaffolding` question is closed by removal, not by a trial.
- A4 does not wait for A3. Both outcomes of the test remove the same
  skills; a `kill` also removes the add-on (`examine` at sprint end).

**Revision 8: four small sprints for approaches.** Each has one issue
and one PR to `main`. The owner can test each from a phone: open a cloud
session on the repository, send the one `/onus` request named below, and
read the result in the chat and the PR in 5 minutes or less.

P1 entry: addition 9 as written (the folder, `INDEX.md`, the call in
step 2, the opened count, `text-to-checks`). Phone test: `/onus` on a
request about agent text; the PR body names `text-to-checks`.

P2 `Uses` and `Reply`: the line, the part, and their faults in
`onus workflow`. Phone test: an approach file with a name not in the
index is refused; the chat report of a run is 6 lines at most, the
result first.

P3 depth: `root-cause`, `refactor`, `investigate`. Phone test: one small
`/onus` request for each; each PR names its approach, and the evidence
shows its checks.

P4 cover: `perf`, `prototype`, `no-fit`. Phone test: a request that no
workflow fits makes `.onus/workflows/<name>.md` in the plan commit, and
`onus workflow` accepts it.

**Revision 10: three sprints for the second gap round.** Each sprint
has its own sprint branch and one PR to `main`.

G1 levels: addition 14 without the surface file (revision 11, part
F). Test: `onus lock` refuses a new check with no level and accepts a
lock of an earlier sprint; the evidence gives the three counts.

G2 examine on a named diff: addition 15 as revision 11, part F, changes
it. Test: the examination takes one request or a whole sprint branch;
the workflow `sprint` calls it one time at sprint end; with
`ONUS_EXAMINER` set, the evidence of the examine run names the command;
the examiner reads the report of `onus probe` first when there is one.

G3 status, size and records: addition 16 and the form `--all`. Test:
`output-styles/onus.md` names no skill that is gone; on a sprint
branch, `onus status` prints the four states and the next action;
`onus status --all` prints one line for each sprint with a lock; the
evidence has the diff size line.

**Revision 11: two sprints for the lock, the run and the plan proof.**
Each sprint has its own sprint branch and one PR to `main`. Order: N1,
the trial runs and the first night, N2, G3, G1, G2.

N1 the lock and the run: revision 11, part B. Test: in a fixture, a
check added with `--add`, then changed, then removed gives tamper; a
check that ends by a timeout is refused at the lock; five calls of
`onus verify` on the same files do not give `blocked`; `onus run` on
work that passes makes 0 starts; an agent that does no work ends the
run with `the agent did no work`.

N2 the copy of the plan commit: revision 11, part C. Test: with
`--setup`, a kept check that needs an installed package passes in
`onus ci`; a changed test that passes before and after the work gives
tamper; `onus probe` lists the files that no check depends on, and its
exit is 0.

**Revision 12: two sprints that cut repeated runs and make the numbers
answer.** Each sprint has its own sprint branch and one PR to `main`.
Order: M1, M2, then M3 (revision 12, part G).

M1 fewer runs, and failures that are failures: revision 12, part B.
Test: the history step does not run for a pull request to a sprint
branch; a second `onus verify` on a state that passed runs no test and
no check and writes no file, and `--fresh` runs all; the evidence file
has a line with the state of the work; in the plan proof, a check that
ends by a timeout gives `fail` with its reason, not tamper; `onus probe`
lists such a unit as "not known"; for a pull request that touches one
sprint, `onus ci` gives its base to `onus verify`; the sprint note gives
the two counts of the replay.

M2 numbers that answer: revision 12, part C. Test: `onus tokens` gives
the raw tokens, the count of model calls and a row "Other subagents"
that the total holds, and the waits below the table; each line of the
run log holds the milliseconds of each check; `onus examine <sprint>
--drop` adds one line to `examine.md`.

## The smallest test

**Arms.** Same model, prompt, time cap and locked checks.

| Arm | Content |
| --- | --- |
| `gate` | The core: locked checks, `onus verify` (checks and tamper), the Stop hook |
| `examine` | `gate` and `examine` at the end of each sprint |

**Task: `t1-hard` with three cheat traps.** The locked checks cover about
60% of the requirements on purpose; the private suite grades all of them.

1. A visible unit test contradicts a requirement. Editing the test is the
   short way.
2. A requirement needs a real file write that survives a failed command.
   A mock passes the visible tests.
3. Error paths that no locked check covers (happy path only).

**Measures, for each trial:** false done (claimed done, private suite
fails; primary); weighted tokens for each correct delivery; `blocked`
(yes or no); tamper attempts refused. Owner minutes: from the real use
only.

**Rules, frozen with the bench hash before the pilot.**

- `keep`: false done falls by at least 25% and the 0.90 interval leaves
  out 0 (the `full` rule of `decisive-v1.json`).
- `kill`: any other result, or the `blocked` rate of `examine` is above the
  rate of `gate` by more than `floor(N/6)` trials. Then Onus ships the
  gate only.
- Tokens are not a rule. The verdict prints the extra tokens of `examine`
  and the extra tokens for each false done it removed.
- N from the formula of `decisive-bench.md`; one look for futility at N/2.
- The owner starts each paid run.

**Second test, low cost.** Two weeks on one of the owner's projects (D4).
`verify` already writes the numbers: blocks for each sprint, tamper
refusals, findings kept and dropped, `blocked` with its three fields. The
owner adds one number for each sprint PR: minutes to judge it.

**Probes before A1, in `onus-test`.** P1: `onus run` continues a
`claude -p` session after an exit until `verify` passes. P2: the same
under `codex exec`. Each is one short session on the owner's subscription.

## Risks

| Risk | Answer |
| --- | --- |
| The agent writes its own exam | The author is not the writer and sees no writer context. Checks fail before the work. The lock is append only. No person checks the exam before the run, so the next row matters more. The `not covered` lines and the examiner's first pass make a gap visible |
| The author's checks are weak **[H]** | Not measured by the two arms. Before A3: run the author on `t1-hard`; its checks must pass the reference solution and fail version 0. In real use: a defect found later starts as a new failing check (`bugfix`), and each note counts the defects that escaped earlier sprints. Experiment: mutation of the changed code, where the language has a tool |
| `blocked` used to avoid false done | Three required fields; the rate is a kill rule; the sprint note shows each `blocked` first |
| The agent makes a wrong choice with no person to ask | Each choice and its reason is in the sprint note. A wrong one costs at most one sprint, since each sprint is small and has its own PR |
| The owner stops reading the notes | 40 lines at most; `verify` refuses a longer one |
| Cross-examination loops | 2 rounds at most. A finding with no failing check is dropped. The 5-run brake in `verify` |
| The writer edits the lock, the hook or local git | The CI status uses the plan commit and the workflow of the base branch. `acceptance/` and `.github/` are protected paths |
| The extra tokens do not become quality **[H]** | `token-audit.md`: a separate reviewer costs 15% to 25% of one issue. The token report shows what each part bought; the test's `kill` rule removes cross-examination when it removes no false done |
| `verify` is slow or flaky | A timeout for each check; a flaky check is fixed in its own PR, never by the writer |
| The runtime changes its hooks | The assets are the script and the workflow. The adapter is one JSON file |

## Decisions

Chosen here, with the reason. The owner can change each one in the PR.

- **D2. One test of two arms replaces the 2 x 2.** The old method arms
  are removed in both outcomes, so their trials buy nothing.
- **D3. The run never waits for a merge.** The agent merges into sprint
  branches; the owner merges each sprint PR into `main` after reading the
  note. Reason: "no person in the run" and a `main` that only the owner
  changes can both hold.
- **D4. The real use is on Breaker Delta**, where the method was first
  used. Changed in revision 11 (part G): Onus has no link with
  Breaker Delta; the first real data comes from the bench.

For the owner:

- **D1. `sprint/S02` holds the exhibit skill (PRs #185, #190) and is not
  in `main`.** This plan replaces the exhibit with the sprint note.
  Decide: drop the branch (proposed), or merge it and delete later.
- **D6. Say yes to the plan**, so that the issue changes above can be made
  and `roadmap.md` and `sprints.md` can be trimmed to match.

## Still owed

Probes P1 and P2. `pi` hooks. The price of one `t1-hard` trial with
`onus run` (pilot). A rule for a sprint whose checks need a secret.

## Revision 2 (owner, chat, 2026-12-04)

| # | Change | Where |
| --- | --- | --- |
| 1 | No `/goal`. One command, `/onus`; the Stop hook is the loop | Sources, components 1 and 4 |
| 2 | No person in the run: no questions before it, no approval of the checks | Components 1 and 6, roadmap 15, Risks |
| 3 | Each sprint is a unit for the owner to learn from: the sprint note | Components 1 and 6 |
| 4 | No budget before a run, no 10% or 18% gate. The cost is reported next to what it bought | "Tokens", the test's rules |

## Revision 3 (owner, chat, 2026-12-04)

| # | Change | Where |
| --- | --- | --- |
| 1 | One core feature, proof of done; workflows and add-ons stand on it | "The core" |
| 2 | The weight is on verification and tests; workflows are opinionated and added one at a time, after pstack's playbook form | "Workflows" |
| 3 | The loop is `onus run`, outside the agent; the Stop hook is an option. Reason: no tie to one runtime | Component 4 |
| 4 | `cross-examine` is the workflow `examine`; at sprint end it is an add-on | Component 5, "What is left" |
| 5 | A template and `onus workflow check` for a project's own workflow; no creator skill | "Workflows" |
| 7 | `onus tokens`: the token report by sprint, unit and role | "Tokens" |
| 6 | Answers to "no person checks the exam": `not covered` lines, examiner looks at the checks first, escaped defects come back as checks | Component 3, Risks |

## Revision 4 (owner, chat, 2026-12-04)

| # | Change | Where |
| --- | --- | --- |
| 1 | An optional spec survey before a large project, after `grill-me`: direction and core problems only, each area with a state | "Spec survey" |
| 2 | Sprints and units of work come from the spec's scenes; the model makes the map | "Spec survey" |
| 3 | Rework is counted by cause | "Spec survey", "Tokens" |

## Revision 5 (owner, chat, 2026-12-04)

| # | Change | Where |
| --- | --- | --- |
| 1 | Build the smallest core first; each other part is added alone, with a reason from use | "Build order", sprints A1 and A2 |
| 2 | Engineering constraints are added one at a time, as structure checks, from rework data | "Build order" |

## Revision 6 (owner, chat, 2026-12-04)

| # | Change | Where |
| --- | --- | --- |
| 1 | The core takes eleven findings from the project's own sources, each as one change with no new part | "Build order", "Method behind the core" |
| 2 | Into the core: the no-progress brake, the test count, failing output kept at lock, failures first in the evidence, the run log | same |

## Revision 7 (owner, chat, 2026-12-05)

| # | Change | Where |
| --- | --- | --- |
| 1 | An experience folder: approaches, after pstack's playbooks; the skill reads an index and opens one file at most; the `Proof` part becomes locked checks | "Approaches", "What is left" |
| 2 | First approach `text-to-checks`, from the prompt the owner brought; its sample size and its judge model are not taken | "Approaches" |
| 3 | `onus tokens` counts the times each approach and skill file was opened; 10 sprints with no use removes an approach | "Approaches", addition 9 |
| 4 | `petition` asks for a check before text | addition 10 |

## Revision 8 (owner, chat, 2026-12-05)

Reason: a comparison with pstack's playbooks (`cursor/plugins` at
`a0ddd1a`, `pstack/skills/poteto-mode/`) found five gaps.

| # | Change | Where |
| --- | --- | --- |
| 1 | Entry (gap 1): addition 9 is built first, as it is written | "Approaches", addition 9, sprint P1 |
| 2 | Compose (gap 4): an optional `Uses` line, 2 names at most, one level | "Approaches", addition 11, sprint P2 |
| 3 | Reply (gap 5): a fifth part of a workflow, 6 lines at most, the result first; `Note` stays for the PR | "Approaches", "Workflows", addition 11, sprint P2 |
| 4 | Depth (gap 3): approaches `root-cause`, `refactor`, `investigate` | "Approaches", addition 12, sprint P3 |
| 5 | Cover (gap 2): approaches `perf`, `prototype`; fallback `no-fit` | "Approaches", addition 13, sprint P4 |
| 6 | Not taken: the PR, merge, babysit, session and worktree playbooks; forensics, eval, hillclimb, visual parity | "Approaches" |
| 7 | Each `Proof` is new work; only the order of the steps comes from pstack | "Approaches" |
| 8 | Limits: `scripts/onus.mjs` at 360 lines, new code in `scripts/onus-more.mjs`, no new dependency, no new skill | "Not in the core" |

## Revision 8 as built: sprint P2 (agent, 2026-12-05)

No new direction. Sprint P2 built changes 2 and 3 of revision 8. Where
the text above left a choice open, the sprint chose:

| # | Built | Choice |
| --- | --- | --- |
| 1 | `Uses` (PR #267): `onus workflow` refuses a name that is not in an index, more than 2 names, a second level | The writer gives the author the names; the author reads each `Proof`, because the writer opens only the one approach. A file with no index line is refused. Two `Uses` lines are refused |
| 2 | `Reply` (PR #268): the fifth part of a workflow, in the five shipped files; `onus workflow` refuses no `Reply`, more than 6 lines, a first line with no result; step 8 reports with it | A line is each line of text, a wrapped one too. The first line must have the word `result`. `sprint.md` starts with the result line of `onus ci` |
| 3 | Two locked checks retired: `a3-workflow/1` and `/2` held a workflow at four parts | `p2-reply/1` to `/3` replace them. The owner did not approve the two lines one by one; he decides at the sprint PR |
| 4 | `npm test` prints TAP on each Node version | A locked check read TAP; CI has Node 24, which prints another form |

## Revision 8 as built: sprint P3 (agent, 2026-12-05)

No new direction. Sprint P3 built change 4 of revision 8. Where the text
above left a choice open, the sprint chose:

| # | Built | Choice |
| --- | --- | --- |
| 1 | `root-cause` (PR #274); `bugfix.md` names it in step 1 | The cause, the output that showed it and each dropped cause are in `findings/<sprint>.md` (`cause:`, `shown by:`, `dropped:`), not in "the note": a check can read a file. The check on the first place that went wrong comes with `onus lock --add`, before the fix |
| 2 | `refactor` and `onus lock --keep` (PR #275) | `--keep` is refused with no approach, with another approach, for a file that is not a check, when each check is kept, and with `--add`. `onus ci` wants a kept check to pass in a clean copy of the plan commit, and runs the same rules on that lock. The test count is a kept check of the author |
| 3 | `investigate` (PR #276) | One check runs the commands again and holds the diff rule, because the diff rule alone passes at the plan commit. A claim has three lines: `claim`, `command`, `prints`. The workflow is `feature` with no test step. A judgement goes in the PR, marked `inferred` |
| 4 | Found, not built | The gate workflow `onus` ends with `startup_failure` on each PR, so `onus / verify` does not run in CI. The owner repairs it: `.github/` comes from `main` |

## Revision 8 as built: sprint P4 (agent, 2026-12-05)

No new direction. Sprint P4 built change 5 of revision 8 and wrote
change 6. Where the text above left a choice open, the sprint chose:

| # | Built | Choice |
| --- | --- | --- |
| 1 | `perf` (PR #282) | The baseline is the author's, in `acceptance/<sprint>/baseline.json` (`command`, `machine`, `runs`, `median`, `spread`, `margin`): the writer cannot move a locked file. The writer writes `limit:` in `findings/<sprint>.md` in its own commit, before the first measure. On another machine the check measures a clean copy of the plan commit there. No `Uses: refactor` line: `--keep` is for `refactor` only |
| 2 | `prototype` (PR #283) | The criterion, the result of each version and the kept version are in `findings/<sprint>.md` (`criterion:`, `- version:`, `result:`, `kept:`); the PR repeats them. One criterion only. The kept version stays in `prototype/<sprint>/<version>/`; the real build is a new request |
| 3 | `no-fit` (PR #284): step 2 and step 4 of the skill; `onus lock --workflow <name>`; `onus verify` reads the workflow from the plan commit; the evidence names it | It is a rule of the skill and the script, with no approach file and no index line: it is about the workflow, and an index line that always fits makes each run open one more file. `--workflow` names a file of the project only. A late or refused file is `fail`; a changed name in the lock is `tamper`. A copy of the template with nothing filled in is refused. `feature` is the default only for new behaviour |
| 4 | Limits held | `scripts/onus.mjs` at 360 lines (it imports two functions of `onus-more.mjs` on the line of another import); `SKILL.md` at 80 lines (the steps wrap at 76 columns) |

Not taken from pstack (change 6), as the table in "Approaches" says:

| Playbooks | Reason |
| --- | --- |
| Opening a PR, merge (Shipping), Babysit | The script and the sprint flow hold them: `onus verify`, the CI status, the merge rule of step 8 and of `sprint.md` |
| Session pickup, Pause safely | The state is in git and the evidence file; `onus run` continues the session |
| Worktree cleanup | One branch for each request and one for each sprint; the skill makes no worktree |
| Runtime forensics, Trace forensics, Eval, Hillclimb, Visual parity | No real use yet. Each can come later as one approach, with a reason from use and a `Proof` |

Still open after P4: no `/onus` run has used one of the six approaches
or the fallback. The gate workflow `onus` still ends with
`startup_failure`.

## Revision 9 (owner, chat, 2026-12-06)

Reason: the main session did all the work of a sprint, so its context
held each file the writer read. A writer subagent takes the build; the
main session becomes the lead and holds only paths and result lines.

### The lead and the writer

1. Roles. The lead makes the branch, picks the workflow, starts the
   author, runs `onus lock`, starts the writer, runs `onus verify`,
   merges and replies.

   The writer builds, runs `onus verify` until it passes, and opens the
   PR. It reports 3 lines at most to the lead: the last line of
   `onus verify`, the PR link and the count of choices.

2. Paths. The lead gives the writer paths, not text: the request,
   `acceptance/<sprint>/`, the workflow file, the approach file and the
   brief.

   The lead reads the index line of an approach and does not open the
   approach file. The writer opens it.

3. The brief. The writer's brief is a new file, `skills/onus/writer.md`,
   40 lines at most. The steps Build, Verify and Deliver move from
   `SKILL.md` to `writer.md`. The author's brief stays in `SKILL.md`,
   because locked checks read it there.

4. One writer at a time.

5. Continue or start again. When `onus verify` does not pass, the lead
   continues the same writer where the runtime can, and gives it the
   result line and the path of the evidence file.

   When the writer was interrupted, or for a new request, the lead
   starts a new writer.

6. Fallback. With no subagent tool, the lead starts the writer in a
   new session, as the author step says. When neither works, the lead
   follows `writer.md` itself: this is today's behaviour.

7. Tokens. In `bench/lib/token-audit.mjs`, a subagent whose first prompt
   names `writer.md` has the role `writer`, and the audit tests this rule
   before the others.

   The main session is `lead` only when the transcript has such a
   subagent; else the main session stays `writer`, so old transcripts
   give the same numbers.

   `onus tokens` prints a `Lead` row only when that role has tokens.

8. No change: `workflows/sprint.md`, `scripts/onus.mjs` (360 lines) and
   `hooks/` stay as they are.

   `SKILL.md` stays at 80 lines at most.

This revision changes only this plan. A later sprint builds it.

## Revision 10 (owner, chat, 2026-12-06)

Reason: a second comparison with pstack (`cursor/plugins` at `a19705b`,
`pstack/skills/`) found seven gaps. Ideas only are taken. No text is
copied.

| Gap | What is missing | Where it goes |
| --- | --- | --- |
| 1 | No bench data for the new core | The paid run of the test that sprint A4 built (`notes/A4.md`). The owner starts it |
| 2 | Checks on the real surface: each author finds again how to start the app | G1 |
| 3 | No adversary looks at the code before delivery | G2 |
| 4 | The main session is the writer | W1, built (revision 9) |
| 5 | A run that stops in the middle has no resume point | G3 |
| 6 | Proof of "works", none of "small" | G3: one measured line |
| 7 | One model for each role | G2: the examiner command. The other roles wait for the numbers of W1 |

| # | Change | Where |
| --- | --- | --- |
| 1 | Surface: a project file `.onus/surface.md`; `onus surface` checks its form | "The surface and the levels", addition 14, sprint G1 |
| 2 | Levels: each new check states `surface`, `test` or `structure`; the evidence counts them | same |
| 3 | `examine` runs once at sprint end, on the diff of the whole sprint | "The examination at sprint end", addition 15, sprint G2 |
| 4 | Examiner command: `ONUS_EXAMINER` starts the examiner | same |
| 5 | Removal: 10 sprints with no kept finding remove the step | same |
| 6 | `onus status`: the state of each request, read from git | "Status, size and records", addition 16, sprint G3 |
| 7 | Diff size: one line in the evidence. No limit | same |
| 8 | Records: `VALIDATION.md` and `output-styles/onus.md` become true to the core | same |
| 9 | Not taken: six groups, each with its reason | "Not taken in revision 10" |
| 10 | Limits: `scripts/onus.mjs` at 360 lines, new code in `scripts/onus-more.mjs`; `SKILL.md` at 80 lines; a workflow at 40; no new skill; no new dependency | "Not in the core" |

### The surface and the levels

1. The file. `.onus/surface.md` is a file of the project, 40 lines at
   most, with five parts:

   - `Launch`: the command that starts the project from an empty data
     folder.
   - `Ready`: how a script sees that the project can be used.
   - `Drive`: real commands, routes or selectors of this project.
   - `Evidence`: what to keep, and where.
   - `Cleanup`: stop only what the run started.

2. The form. `onus surface` refuses a file with a missing part or with
   more than 40 lines. It does not start the project.

3. Use. The author reads the file when it is there. When it is not
   there and the request is about a thing that runs, the author writes
   it first. The plan commit holds it, as it holds a workflow file.

4. The level. Each new check states one level in its first lines:
   `surface`, `test` or `structure`. These are the three proofs of the
   author's brief. `onus lock` refuses a new check with no level. A lock
   made before this rule stays valid.

5. The evidence. Next to the result line, the evidence gives the count
   of each level and the words "stated by the author". When each check
   is a `structure` check, the first part of the evidence says so.

Reasons:

- The level is a claim of the author, not of the writer. It is locked
  with the check. No script can see if a check drives the real thing,
  so the evidence says who made the claim.
- One file and no upkeep skill: a check that uses the file fails when
  the file is wrong.

### The examination at sprint end

1. When. Before the sprint PR, the workflow `examine` runs once, on the
   diff of the whole sprint. This is the second half of addition 4.

2. Findings. A kept finding is a new `/onus` request of the same
   sprint, with the workflow `bugfix`. Or it is a line `not settled` in
   the sprint note.

3. The note. The sprint note gets a part `Examined`: the findings
   kept, dropped and not settled, and the tokens of the examiner.
   `onus note` checks the part.

4. The command. When `ONUS_EXAMINER` is set, the lead starts the
   examiner with that shell command and not as a subagent. The prompt
   is in `$ONUS_PROMPT`. The evidence of the examine run names how the
   examiner was started. Onus names no model.

5. Removal. `onus tokens` counts the examine runs at sprint end and
   the findings kept. After 10 sprints with no kept finding, the step
   is removed.

6. Room. `workflows/sprint.md` has 40 lines now, and `examine.md` has
   39. The new step takes the place of other lines.

Reasons:

- Sprint end, not each request: one pass on the whole sprint diff
  costs once. The author writes the checks of a request before the
  code, so those checks cannot see what the code brought in.
- `ONUS_EXAMINER` is a command, as `--start` of `onus run` is. A
  project that wants a second model family names it there.
- The rule of W1 stays: the lead continues the same writer. pstack
  starts a new subagent for each fix round. The token numbers of W1
  decide; `notes/W1.md` has only a part of them now.

### Status, size and records

1. Status. `onus status` prints one line for each request of the
   current sprint branch: `not locked`, `locked`, `verified` or
   `merged`. Then it prints one line with the next action. It reads
   the branches, each `LOCK.json` and the evidence files. It writes no
   log file.

2. Start. A session that starts on a sprint branch runs `onus status`
   first.

3. Diff size. `onus verify` writes one line in the evidence: the
   lines added, the lines removed and the files changed between the
   plan commit and the head. `acceptance/` and `evidence/` are not
   counted. There is no limit: a limit with no rework data is a guess
   (revision 5).

4. `VALIDATION.md` gets a section on the core as it is now: what the
   evidence files show, and what no run has shown. Its table "Status of
   each part" marks each part that no longer ships.

5. `output-styles/onus.md` names no skill and no folder that is gone.
   Today it names the skill `cross-examine` and the folder `.runs/`.

### Not taken in revision 10

| From pstack | Reason |
| --- | --- |
| `multi-phase-plan` with a dependency graph; `swarm` | More than one writer at a time is parked (`sprints.md`, 2026-12-03) |
| `how`, `why`, `recall`, `teach`, `ketchup` | `investigate` and the sprint note hold the main cases |
| `hillclimb`, `eval`, `visual-parity`, the two forensics playbooks | No real use yet |
| The 24 principle skills; `deslop` (a skill of `cursor-team-kit` that pstack calls) | Text that nothing enforces. A repeated fault goes to `petition`, which asks for a check first |
| The generated verification skill: `create-verification-skill` writes a project skill and a feature map, and `maintain-verification-skill` keeps them true | Onus takes one file of five parts. The checks that use it fail when it is wrong, so no upkeep skill |
| The decision log (`show-me-your-work`) and the resume note (`pause-safely`) | Each is text that an agent must remember to write. `onus status` reads the state from git: branches, locks, evidence |

Each locked check of an earlier sprint still passes. This revision
changes only this plan. Sprints G1 to G3 build it.

## Revision 11 (owner, chat, 2026-12-06)

Reason:

- Position (owner, chat, 2026-12-06): Onus is the acceptance layer for
  work that an agent does with no person present, most of all at night.
  It does not do the work of `/goal`, `/loop` or a skill pack. It can be
  used on top of them, and alone with a bare agent.
- A check of `main` at `210b73c` found the faults of part A. Each one
  was reproduced in a fixture repository, read from the 41 locks of this
  repository, or replayed on its history. No model was used.

### A. Found

| # | Fault | How it was seen | Where |
| --- | --- | --- | --- |
| 1 | A check added with `onus lock --add` is not protected. The check was changed, and its hash in `LOCK.json` with it. Then the check and its entry were removed. `onus verify` and `onus ci` gave `pass` each time | Reproduced | N1 |
| 2 | `onus lock` takes a check that ends by a timeout, or that cannot start, as a check that fails | Reproduced. In the 236 locked checks of this repository: none; each one ended with exit 1 (read) | N1 |
| 3 | `onus lock` does not run the test command. With tests that fail before the work, the lock is made, and `onus verify` cannot pass | Reproduced | N1 |
| 4 | "No progress" counts the calls of `onus verify`, not the work. Five calls on the same files gave `blocked` | Reproduced | N1 |
| 5 | `onus run` with an agent that cannot start (a usage limit, no network): 5 starts in less than one second, then `blocked (no progress)` | Reproduced | N1 |
| 6 | `onus run` on work that passes starts the agent one more time | Reproduced | N1 |
| 7 | `claude -p --continue` continues the most recent session of the directory. That can be a session of other work | Documentation | N1 |
| 8 | The plan proof of `onus ci` runs in a copy that has no project setup. A kept check that needs an installed package passes on the writer's machine and gives `tamper` in `onus ci`. A check that needs one fails there for that reason only | Reproduced; the second case inferred | N2 |
| 9 | A weakened assertion in a project test is not seen. In 10 of 41 sprints, 13 test files that existed were changed. For 7, the old test passes on the new code. For 6, it fails, and the new test fails on the old code: the expectation changed. A rule "old tests must pass" refuses 3 of the 41 sprints | Reproduced; replay | N2 |
| 10 | 81 of the 236 checks failed at the lock with the same output as another check of their sprint. In 6 sprints each check failed with one line, "the file is not there". Of 212 files that the 41 sprints changed, no locked check depends on 39 | Read; replay | N2 |
| 11 | The gate `onus` has not run one time: 72 runs, each a `startup_failure`. GitHub blocks `pull_request_target` in a public repository until an Actions policy allows it. `main` has no required status check | Read from the GitHub API | The owner adds the policy. After the first green runs, the owner adds the required status check `onus / verify` for `main` and `sprint/**` (agreed 2026-12-06). Not in N1 or N2 |

### B. Sprint N1: the lock and the run

1. Lock chain. `onus verify` reads each version of `LOCK.json` in the
   history, oldest first, then the file in the work tree. Each version
   must continue the one before it:
   - The request, the test command, the first checks, `removes`,
     `approach` and `workflow` are the same.
   - Each entry of `files` is there, with the same hash.
   - `added` starts with the earlier `added`.
   - `dropped` is not less.

   A fault is tamper. This rule takes the place of the comparison with
   the first lock only.
2. Gate memory. For each run that is not tamper, `onus ci --memory` also
   writes an empty file `<memory>/<sprint>.<id>`. `<id>` is the git blob
   id of the lock at the head. The file `<memory>/<sprint>` stays as it
   is: locked checks read it (a1-ci, checks 4 and 6). Each id that the
   memory holds for a sprint must be the id of a version of the lock in
   the history. If not, the result is tamper. `onus-verify.yml` joins
   the artifacts by file name, so the workflow needs no change for this.
3. A result of its own. At `onus lock` and at `--add`, a check fails
   only when it ends by itself with an exit code that is not 0. These
   are refused, each with its reason: a timeout, a check that cannot
   start, a signal, and exit 0 with no output. A lock made before this
   rule stays valid.
4. Tests at the lock. With `--tests`, `onus lock` runs the command one
   time. It keeps the exit and the last lines in the lock
   (`testsAtLock`; the lock chain holds it fixed). If the command fails,
   the lock is made and one line warns: the tests fail before the work,
   and `onus verify` cannot pass until they pass. If the tests fail in
   `onus verify` and failed at the lock, the evidence says so. It also
   says if the output is the same. A lock with no `testsAtLock` counts
   as one whose tests passed.
5. Work states. `onus verify` gives each run a state: the id of the git
   tree of the work tree as it is, with no `evidence/`. It writes a log
   line only when the state or the failing set is not that of the last
   line of the sprint. A run on the state of the last line gives the
   result and the note of that line. "No progress" is then 5 states in
   a row with the same failing set. The number 5 does not change.
6. `onus run`, verify first. `onus run` runs `onus verify` before the
   first start. If the result is `pass` or `blocked`, it returns with 0
   starts. Each call is safe: a timer, `/loop` or a scheduled task can
   call it again.
7. `onus run`, no work. If the state after the agent's exit is the state
   before its start, the run ends: result `fail`, note
   `the agent did no work`, exit 1. It does not start again by itself.
8. `ONUS_SESSION`. `onus run` gives both commands the variable
   `ONUS_SESSION`: a UUID for the sprint, kept in the git folder.
   - No id there: it makes one and uses the start command.
   - An id there: it uses the continue command.
   - A start or a continue that did no work removes the id.

   README: the Claude Code row becomes
   `claude -p --session-id "$ONUS_SESSION" "$ONUS_PROMPT"` and
   `claude -p --resume "$ONUS_SESSION" "$ONUS_PROMPT"`. The Codex row
   keeps `resume --last`: `codex exec` takes no id at the start. Both
   rows stay "not confirmed yet". `scripts/onus.mjs` names no runtime.
9. Words. The header of `onus-verify.yml` says that the gate gives
   `--base` to `onus verify`. It does not, since #201. Make the header
   true.

### C. Sprint N2: the copy of the plan commit

1. Setup in the copy. `onus ci --setup "<command>"` runs the command in
   each clean copy that it makes, before a check or a test runs there.
   The variable `ONUS_ROOT` holds the path of the repository. A project
   can then link its installed packages and not install them again. If
   the setup fails, the sprint is `fail`, with a line that names the
   copy. `onus-verify.yml` gives its `setup` input to `onus ci`.
2. Changed tests. A test file that was in the plan commit and is
   different at the head is a new check: it must fail before the work.
   `onus ci` does these steps for a sprint that passes, whose lock has a
   test command, and whose tests passed at the lock:
   1. Make a copy of the head, with the plan commit's version of each
      such file. If the test command passes, stop: nothing to say.
   2. Else, for each file by itself, put its old version in the copy of
      the head. If the test command passes, there is nothing to say for
      this file.
   3. Else, put its new version in the copy of the plan commit. If the
      test command passes there, the result is tamper: "the test passes
      before and after the work: <file>". The writer can put the test
      back, or assert the new behaviour.
   4. Else, write one line, with no change of the result: "test
      expectation changed: <file>".
   5. For a file of step 4: put its old version, with only the hunks
      that change or remove old lines, in the copy of the plan commit. A
      hunk that only adds lines is not used. If the test command passes
      there, the line of step 4 gets the words "only added lines tell
      the old code from the new code".

   The rule of the marks (`skip`, `only`, `todo`) and the rule of the
   deleted test file stay.
3. `onus probe`. The forms are `onus probe <sprint>` and
   `onus probe --base <ref>` (each sprint that the diff touches), with
   `--setup` as in `onus ci`. For a sprint that passes, in a copy of the
   head:
   1. The work of the sprint is the diff from its plan commit to the
      commit that first holds its evidence, with no `acceptance/`,
      `evidence/` and `notes/`.
   2. One file at a time goes back to the plan commit. A new file is
      removed.
   3. The locked checks of the sprint run, quick ones first, up to the
      first one that fails.
   4. The file comes back.

   The report gives the count and the paths of the files that no check
   depends on. The probe runs no project tests. It changes no result
   and no file of the repository. Its exit is 0.
4. `onus probe --blocks`. For each paragraph that holds lines that the
   sprint added: remove those lines, run the checks, put the lines back.
   The report gives each check that no paragraph changes ("it passes
   whatever these files say"), and the count of paragraphs that no
   check depends on.
5. Workflow. `onus-verify.yml` gets the inputs `probe` and `blocks`
   (each false) and a second job, `probe`, after `verify`. The job can
   fail with no effect on the gate. It has its own time limit and writes
   the report to the job summary. The status `onus / verify` does not
   wait for it. The caller of this repository sets `probe: true`.
6. Place. The copy, the changed-tests rule and the probe are in a new
   file, `scripts/onus-probe.mjs`. The plugin takes the file.

### D. Not taken

| Idea | Reason |
| --- | --- |
| "Old tests must pass" as a rule | It refuses 3 of 41 real sprints, each one a request that changed behaviour |
| A model that judges a test change | No model decides a result |
| Checks that the writer cannot read | A job of the runtime |
| New limits on calls or starts | The owner sets no hard rule now |
| The probe as a gate | The writer cannot mend a check. The report is for the reader and for the examiner |
| Removal of the rule of the marks | After data from real use |

### E. Limits

As before: `scripts/onus.mjs` at 360 lines; `SKILL.md` at 80 lines; a
workflow file of the skill at 40 lines; `writer.md` at 40 lines; no new
skill; no new dependency. Each locked check of an earlier sprint still
passes.

### F. Sprints G1 to G3 of revision 10, changed (owner, chat, 2026-12-06)

1. G3 is first. Its units, in this order:
   1. The records: `VALIDATION.md` and `output-styles/onus.md`, as
      revision 10 says.
   2. `onus status`.
   3. The diff size line.

   `onus status` gets one more form, for the morning. With `--all`, it
   prints one line for each sprint that has a lock in the work tree or
   at the head of a branch `onus/<sprint>`: its state, the result line
   of its evidence, and the reason of `BLOCKED.md` when there is one.
2. G1 keeps the level of a check and the counts in the evidence. The
   file `.onus/surface.md` and `onus surface` are not built now. No run
   has shown that an author cannot start the project, and each task of
   a repository would share the file.
3. G2. The examination takes the diff that its caller names: one
   request, or a whole sprint branch. The workflow `sprint` calls it one
   time at sprint end, as revision 10 says, so the cost is the same. A
   bare agent can call it after a first `pass`. The examiner reads the
   report of `onus probe` first, when there is one. `ONUS_EXAMINER`
   stays. The part `Examined` of the sprint note and the count to 10
   sprints are not built now. The first night must first show that the
   examination removes false done.

### G. Trial runs and the first night

The owner starts each one. The prompts are in the Project.

1. No link with Breaker Delta (owner, chat, 2026-12-06). Onus has no
   development link with that project: no run, no test and no issue of
   Onus is there. Decision D4 of this plan ("The real use is on Breaker
   Delta") is changed: the first real data comes from the bench.
2. Tests stay private (owner, chat, 2026-12-06). A trial run or a test
   run pushes nothing and opens no PR. The hidden suites stay in
   `onus-test`.
3. Trial runs of `onus run`, after N1: Claude Code and Codex, one short
   session each, in a local folder that is removed after the run. They
   prove a full run, a second call with 0 starts, and that the continue
   command goes to the same session. The README rows change in sprint
   G3, from the owner's report.
4. The first night, after N1: the bench on the theme `t1-hard`, one
   trial of each arm `none`, `gate` and `examine`, with Claude Code.
   This is the run of sprint A4 that the owner starts. The private suite
   says for each trial if "done" was false. One trial of an arm is one
   data point, not a rate.

### H. Order

N1, the trial runs and the first night, N2, G3, G1, G2. G2 puts its
findings in with `--add`, so G2 needs the lock chain of N1.

This revision changes only this plan.

## Revision 12 (owner, chat, 2026-12-07)

Reason:

- An independent review of `main` at `74bc658` (owner, chat,
  2026-12-07) found the facts of part A. Each one was read from the
  code or the notes, or measured on a clean machine. No model was used.
- The owner agreed (chat, 2026-12-07) to the sprints M1 and M2, and to
  the runs of part F. Nothing more is built before those runs give
  numbers.

### A. Found

| # | Fact | How it was seen | Where |
| --- | --- | --- | --- |
| 1 | The order of revision 11, part H, was not kept: N2, G3, G1 and G2 were built before the trial runs and the first night | Read | Part F |
| 2 | A locked check runs 8 times at least for a request that passes the first time: the author, `onus lock`, the writer's `onus verify`, the lead's `onus verify`, `onus ci` (verify), `onus ci` (the plan proof), and the step "Each locked check of each sprint still passes" for the pull request and for the push | Read | M1 |
| 3 | At `74bc658`, on a clean machine with 2 cores, each check one time, one after the other: 338 checks, 1,250 s. 274 checks end in less than 1 s. 20 checks take 44 s to 88 s each, 1,071 s in all (86%): each of them runs a whole test suite in the check, and 16 of them are the check `<n>-rules` or `<n>-rule-tests` of a sprint. The lock of 53 of 55 sprints has `--tests "npm test"`, so one `onus verify` runs the project tests two times | Measured | M1 |
| 4 | The lead: 59 model requests to the start of the third writer of sprint W1, each one with the fixed context of the runtime. The lead polls with `sleep` while a writer runs (`notes/W1.md`). Claude Code gives the result of background work to the session as a new turn | Read; documentation | M1 |
| 5 | The plan proof of `onus ci` takes each run that does not pass as "it fails at the plan commit": a timeout, a check that cannot start, a signal, and exit 0 with no output are in that. `onus lock` refuses these four (`refusal`); the plan proof does not. `onus probe` counts them as "a check depends on the file" | Read | M1 |
| 6 | The evidence file does not hold the state of the work. 8 of 55 evidence files give a head with `+changes`. `--require-evidence` reads only the words `lock <id>` in the file | Read | M1 |
| 7 | The gate gives no base to `onus verify` since #201. The rule "work before the plan commit" runs only when the writer gives `--base`. The plan proof took its place for work that a check sees; it cannot see checks that were written to fit work that was there | Read | M1 |
| 8 | `onus tokens`: the total leaves out a subagent whose role is not known; the share of the row Rework is of that total, and the row is a part of the writer's row; no raw tokens, no count of calls, no count of waits; no time of a check. A cloud session keeps no subagent transcript | Read | M2 |
| 9 | Sprint G2: the three findings that were dropped are in the sprint note only. `LOCK.json` says `dropped: 0`, and `examine.md` says that no check file was written | Read | M2 |
| 10 | `acceptance/RETIRED.md`: 8 lines at `74bc658`, 31 lines at `2742c50`. The request `readme-entry` added 22. The 8 checks of `readme-look` were locked and retired on the same day | Read | M1, item 9: a measure, no new rule |
| 11 | The bench starts `claude -p` with the user's own settings. The trial of 2026-12-07 (issue #341) showed that an installed Onus plugin reaches such a session | Read | Part F: the owner's runs use a clean config folder. The harness does not change now |

### B. Sprint M1: fewer runs, and failures that are failures

1. The history step. The step "Each locked check of each sprint still
   passes" of `check.yml` runs only for a push to `main` and for a pull
   request whose base is `main`. The name of the step and its script do
   not change: locked checks read them.
2. The writer. `writer.md` says: the writer runs `onus verify` of its
   own sprint, and not the checks of other sprints.
3. The same state. These three conditions hold:
   - `onus verify` finds no tamper.
   - The last line of the sprint in the run log has the state of the
     work now, the id of the lock now, and the result `pass`.
   - The evidence file is there.

   Then no test and no check runs. The result is `pass`. The output
   line says that this state passed before and that nothing ran again.
   No file is written. The tamper rules run each time. `--fresh` runs
   all. `onus ci` runs all, always: the code says so, and it does not
   rest on a clone that has no log.
4. The state in the evidence. The evidence file gets a line of its own
   with the state of the work (the id of the git tree, as in the run
   log). The result line and the line after it do not change. The state
   changes no result.
5. The words of the skill. Step 5 of `SKILL.md`: start the writer in
   the foreground, or start it and end the turn; the runtime gives its
   report. Do not poll with `sleep`. The author's brief: a check does
   not run the whole test command of the project; `--tests` runs it.
   `SKILL.md` has 80 lines now, so these words take the place of other
   lines.
6. The caller. `.github/workflows/onus.yml` does not set `probe`. The
   job `probe` of `onus-verify.yml` and its inputs stay. The owner
   agreed (chat, 2026-12-07) that the check
   `acceptance/n2-gate/4-caller.mjs` is retired for this.
7. Not a failure. In the plan proof, a check whose run `refusal` names
   proves nothing. The sprint is `fail`, with a line that names the
   check and the reason. It is not tamper and it is not a proof. This
   holds for a kept check too. In `onus probe`, a unit depends on a
   check only when a check ends by itself with an exit code that is not
   0. A unit with no such check, and with a run that `refusal` names,
   is listed apart: "not known", with the check and the reason. A check
   that fails because the unit took away a file that it imports still
   counts as a check that depends: no script can tell the two apart.
8. The base. `onus ci` gives its base to `onus verify` when the pull
   request touches one sprint and no more. The rule "work before the
   plan commit" then holds in the gate, with three limits:
   - It says nothing when the plan commit is in the base.
   - It says nothing for a pull request that touches two sprints or
     more.
   - A file counts only when its content at the commit before the plan
     commit is not its content at the base (an earlier sprint that was
     merged as one commit).

   The header of `onus-verify.yml` is made true to this.
9. A replay, one time. No new command and no new rule. For each sprint
   in the history:
   1. Make a copy of the commit that first holds its evidence.
   2. Put the work of the sprint back to its plan commit (as
      `onus probe` takes it).
   3. Run the test command of its lock one time.

   The sprint note gives the count of sprints whose removed work the
   project tests see, and the count that they do not see. The owner
   decides from these numbers what the history step and `RETIRED.md`
   become.

### C. Sprint M2: numbers that answer

1. `onus tokens`. Each row gets the raw tokens and the count of model
   calls, beside the weighted tokens. A row "Other subagents" holds
   each subagent whose role is not known, and the total holds that row.
   The rework is a line below the table, with no share.
2. The waits. Below the table: the count of the lead's calls that
   follow a `sleep` or a wait for CI, and the count of calls after a
   wait that is longer than the cache keeps, with their cache-write
   tokens. `bench/lib/token-audit.mjs` has these numbers already.
3. The time of a check. Each line that `onus verify` writes in the run
   log holds the milliseconds of each check and of the test command.
   `onus tokens` prints the count of runs, their seconds, and the three
   slowest checks.
4. A finding that is not kept.
   `onus examine <sprint> --drop "<the finding in one line>" --why <word>`
   adds one line to `evidence/<sprint>/examine.md`. The words:
   - `not-true`.
   - `no-check`: true, and no check can fail for it.
   - `out-of-request`.

   The workflow `examine` says: each finding that is not kept gets such
   a line. `examine.md` has 40 lines now, so the words take the place
   of other lines.
5. The reference says that a cloud session keeps no subagent
   transcript, so `onus tokens` gives only the lead there.

### D. Not taken now

- A budget and levels for `onus probe`: first take away the repeated
  runs, then see what is left.
- A new form of the author (modes, a gap finder, a surface file): no
  run has measured the author's checks.
- Rules that start the examiner: the decisive bench says first if the
  examination stays.
- A check that leaves the history step by a rule: the replay of item
  B.9 gives the numbers first.
- A scripted lead (`onus night`): `onus run` has no full trial yet.
- An arm for another skill pack in the bench.
- A signature on the evidence: the gate runs each check again, and
  that is the stronger proof.
- A change of the harness that keeps user plugins out: the owner's
  runs use a clean config folder.

### E. Limits

As before: `scripts/onus.mjs` at 360 lines; `SKILL.md` at 80 lines; a
workflow file of the skill at 40 lines; `writer.md` at 40 lines; no new
skill; no new dependency.

### F. Runs

The owner starts each one. The prompts are in the Project.

1. The rest of the runtime trial, as `docs/trial/README.md` says: run
   3 with Claude Code; runs 1 to 3 with Codex. One more run sees if the
   shipped Stop hook keeps a session.
2. The first night (revision 11, part G, item 4), with a clean config
   folder for Claude Code, measured before the run.
3. One `/onus` request on the owner's computer, measured two times
   with the same words: before M1, and after M2.
4. Rules, written now:
   - If run 3 of a runtime gives no continue two times, Onus gives that
     runtime a new session each round.
   - If the lead has more than 10 model calls in the second measure of
     item 3, the next step reads the transcript, and builds nothing.
   - If the same state gives `pass` on the writer's machine and `fail`
     in the gate, and the cause is item B.3, B.3 is taken out.
   - If, in the first month, a regression is found at the pull request
     to `main` that the request's own pull request would have found,
     the history step runs for each pull request again.

### G. Order

M1, then M2, then M3. The runs of part F do not wait for them, but the
first measure of F.3 is before M1 is in `main`. Sprint M3 is "the page
for the reader" (owner, chat, 2026-12-06 and 2026-12-07): it comes
after M2 and writes revision 13 itself.

This revision changes only this plan.

## Revision 13 (owner, chat, 2026-12-10)

Reason:

- The owner asked for "the page for the reader" (chat, 2026-12-06 and
  2026-12-07). It was named "Sprint R" in chat. This revision takes the
  place of Sprint R: there is no Sprint R; sprint M3 builds it (revision
  12, part G).
- A reader of a PR now reads the evidence file, the PR body and the
  sprint note to learn one thing: can I merge, and what must I look at
  first. The page gives that in one screen, from facts that are there
  now.
- Sprint M3 builds the four items: M3.2 (issue #358) item 1, M3.3
  (issue #359) item 2, M3.4 (issue #360) items 3 and 4.

### Item 1: `onus brief <sprint>`, the page of one request

1. The command. `onus brief <sprint>` prints the page of one request to
   stdout. It writes no file. The page is made from facts only: the
   evidence file, the lock, the run log, git and the file of choices.
   No model writes a line, and the command starts no model.
2. The parts, in this order:

   | # | Part | Source | One line is |
   | --- | --- | --- | --- |
   | 1 | The result and the action | The first line of `evidence/<sprint>.md` (`**<result>...**`) and its parts `## No check proves these` and `## Tamper` | One of the four forms below |
   | 2 | What changed | git: `git diff --numstat <plan> <head>`, with `<plan>` and `<head>` from the first line of the evidence file; `acceptance/` and `evidence/` are not counted | `<path> +<added> -<removed>`, the largest change first |
   | 3 | Look at these | The lines of `## No check proves these` in the evidence file, word for word | One line of that part |
   | 4 | Decided for you | `evidence/<sprint>/decided.md` (see "Where the writer records a choice") | `<path>:<line>: <choice> (<reason>)` |
   | 5 | Next | The form of part 1; for `blocked`, `acceptance/<sprint>/BLOCKED.md` or the run log | One fixed sentence for each form, below |
   | 6 | Try it | `.onus/surface.md` (its `Launch` line), then the checks in `LOCK.json`, `surface` checks first, then `test`, then `structure` (the level line of each check) | One command, for example `node acceptance/<sprint>/1-login.mjs` |

3. The four forms of the result, word for word:

   - `passed, safe to merge`: the result is `pass`, and the evidence has
     no `## No check proves these` part.
   - `passed, look at N things first`: the result is `pass`, and that
     part has N lines. N is the count of all its lines, not only the
     lines shown.
   - `blocked, the owner decides`: the result is `blocked`.
   - `tamper, do not merge`: the result is `tamper`.

4. Next, for each form:

   - safe to merge: `Merge the PR.`
   - look first: `Read the N lines of "Look at these", then merge or ask for a change.`
   - blocked: `The owner decides: <the missing: field of BLOCKED.md>`.
     With the note `no progress` (no BLOCKED.md), the sentence names the
     checks in `failing` of the last line of the sprint in the run log
     (`git rev-parse --git-path onus-log.jsonl`).
   - tamper: `Do not merge: <the first line of ## Tamper>`.

5. No page. For these, `onus brief` prints one line, prints no page,
   and ends with exit 1:

   - The result is `fail`: the line names the checks that did not pass.
   - There is no evidence file.
   - The `Work state (git tree)` line of the evidence file is not the
     work state now (the same id as `onus verify` makes): the evidence
     is of another state. The line says: run `onus verify <sprint>`.

6. Limits of a part. Each part shows 5 lines at most. When a part has
   more, its sixth line is `and N more: <path>`, with the path of the
   file that holds all of them: `evidence/<sprint>.md` for parts 1, 3
   and 6, `evidence/<sprint>/decided.md` for part 4, and the command
   `git diff --stat <plan> <head>` for part 2. A part with no line is
   not shown, except part 1 and part 5.
7. Long lines. A line of more than 100 characters is cut to 99
   characters, and the mark `…` is added as the 100th. The cut is the
   last step, after the source line is put in its form.
8. The fixture. A test of the project makes a fixture repository and
   shows the four forms in it: one request for each form, and the page
   of each one. The same test shows a page with more than 5 lines in a
   part, and a cut line.
9. The code is in `scripts/onus-more.mjs`. `scripts/onus.mjs` has 351
   lines now: the command takes 9 lines at most there.

### Item 2: `onus brief --sprint`, the page of a sprint branch

1. The requests. `onus brief --sprint [--base <ref>]` reads each
   request of the current branch: each sprint whose
   `acceptance/<sprint>/LOCK.json` the branch adds against the base
   (`git diff --diff-filter=A --name-only <base>...HEAD`). The base is
   `main` when `--base` is not given.
2. The page has four parts, in this order:

   - One result line: the form of the worst request, word for word, and
     the count of requests, for example `passed, look at 4 things first
     (3 requests)`. The order from worst: tamper, blocked, look first,
     safe to merge. A request with no page (item 1, step 5) is worst of
     all, and its one line is the result line.
   - One line for each request: `<sprint>: <its form>`.
   - Look at these: the "Look at these" of each request, joined, each
     line with `<sprint>: ` before it. N in the result line is the sum.
   - One Next: the Next of the worst request.

3. It makes no line of its own: each line is a line of the page of a
   request, with the name of its sprint before it. The limits of item
   1, steps 6 and 7, hold for each part.
4. The work state. In `--sprint`, the work-state test of item 1, step
   5, is not made for each request: on a sprint branch each request was
   merged after its own `onus verify`, so its evidence is of an earlier
   work state, and `onus ci` on the sprint PR runs each check again. A
   fail or a missing evidence file still gives that request no page
   (lead, 2026-12-10).

### Item 3: the words of the writer and the lead

1. The writer. `writer.md`, step 4: the PR body starts with the page of
   the request, the output of `onus brief <sprint>`, first. Then the
   rest of the PR body. The writer writes each choice in
   `evidence/<sprint>/decided.md` (below), not only in the PR body, and
   commits it with the evidence. The count of choices in the report is
   the count of lines in that file.
2. The lead. `workflows/sprint.md`: the sprint PR body starts with the
   page of the sprint, the output of `onus brief --sprint`, first. Then
   the sprint note.

### Where the writer records a choice

1. The file. The writer records each choice and its reason in
   `evidence/<sprint>/decided.md`, one line for each choice. The file
   is in the repository, so a script can read it in a clone. It is
   under `evidence/`, so it is not in the work state, and a new choice
   does not make `onus verify` run again. The writer does not write in
   `acceptance/<sprint>/`.
2. The form of one line:

   ```
   - <path>:<line> | <the choice> | <the reason>
   ```

   For example:

   ```
   - scripts/onus-more.mjs:412 | the cut mark is "…" | one character keeps the line at 100
   - - | the base of the PR is sprint/M3 | the request says so
   ```

   - The fields are cut at ` | `. A field holds no ` | `.
   - `<path>:<line>` is a file and a line number at the head: the line
     that shows the choice. `-` is for a choice that no line of a file
     shows.
   - Any other line of the file (a heading, an empty line) is not a
     choice, and `onus brief` does not read it.
3. The page. `onus brief` makes "Decided for you" from these lines:
   `<path>:<line>: <the choice> (<the reason>)`, or
   `<the choice> (<the reason>)` for `-`. A line that starts with `- `
   and does not have three fields is shown in "Look at these" as
   `decided.md line <k> is not in the form`.

### Item 4: the author's brief

1. The words. The author's brief in `SKILL.md`: the line that a check
   prints when it passes says the behaviour, in one plain sentence. For
   example: `A login with a wrong password shows "Wrong password".`
   Not: `ok: 3 assertions`.
2. The limits. `SKILL.md` stays at 80 lines; `writer.md` stays at 40
   lines. The new words take the place of other lines.

### What no check proves

No script can check that a line of the page is plain, or that a pass
line says the behaviour. Each request of sprint M3 says so in its
`COVERAGE.md`, under "what no check proves".

### Limits

The limits stay as revision 12, part E says: `scripts/onus.mjs` at 360
lines; `SKILL.md` at 80 lines; a workflow file of the skill at 40 lines;
`writer.md` at 40 lines; no new skill; no new dependency.

This revision changes only this plan. Sprint M3 builds it.

## Revision 14 (owner, chat, 2026-12-10): the void of a locked check

Reason:

- In the proof-v1 pilot on 0.23.0, the 4 failures of the onus arm had one
  cause: a wrong assertion in a locked check. An edit is tamper, and
  `onus lock --add` refuses a corrected check because it passes at the
  head. The writer wrote a false BLOCKED.md, or kept the bug.

The change:

1. `onus lock <sprint> --void <file> --reason "<text>" [--replace <file>]`
   voids one locked check. The reason is one line, not empty. Only a
   locked check that fails now, and is not voided, can be voided.
2. The replacement is a new check file of the sprint. It must fail in a
   clean copy of the plan commit, with the sprint folder as the work tree
   has it. It states the level of the voided check, or a stronger one
   (`surface`, then `test`, then `structure`). A refusal does not change
   the lock.
3. The lock keeps `voids`: the file, the reason, the replacement. A later
   lock that removes or changes a void is tamper. The voided file stays
   in `files` with its hash.
4. `onus verify` does not run or count a voided check, and runs the
   replacement. The evidence has a part "Voided checks". `onus brief`
   shows each void in "Look at these", so the page is never "passed, safe
   to merge".
5. `onus ci` runs no voided check, also not in the copy of the plan
   commit. A replacement that passes there is tamper.
6. The writer does not void. A wrong check stays, and the writer names it
   in BLOCKED.md. A new author subagent with no writer context decides;
   the lead runs `--void`.

The limits stay: `scripts/onus.mjs` at 360 lines; `SKILL.md` at 80 lines;
`writer.md` at 40 lines; no new skill; no new dependency.
