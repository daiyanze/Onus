# Plan: two entries, `/onus` and `/onus omni` (sprint M4)

Status: **draft**, 2026-12-08, changed 2026-12-11. Asked by the owner in
chat (2026-12-08). Not built. Sprint M4 comes after sprint M3 and ships as
0.24.0. When it starts, it writes this plan into `assurance-layer.md` as
revision 15 (revision 12 is M1 and M2, revision 13 is M3, revision 14 is
the void of a locked check, PR #408).
Source: `main` at `acd27be`, v0.23.0 (M3 and the void are in `main`).

## The change

| Entry | What it does | Who does the work |
| --- | --- | --- |
| `/onus "<request>"` | Acceptance only: the branch, the author's checks, `onus lock`, the plan commit. Then the session goes on with the work, and the Stop hook keeps it on the work until `onus verify` passes or the work is `blocked`. It sets a rule for the session: each later task is accepted in the same way, and ends with `onus verify` and a report | The session itself, or the skill the person names (for example pstack). Onus starts no writer |
| `/onus omni "<request>"` | All that `/onus` does today: the above, and the lead and writer, the continue of the writer, the merge | The writer subagent of Onus |

`/onus` says what "done" is and proves it. It works with other skills.
Onus does no work itself: it starts no writer, it has no lead and it does
not merge. The session that ran `/onus` does the work, with the skill the
person names, under the Stop hook. `/onus omni` also gives the work to
the writer of Onus.

The loop: in Claude Code the Stop hook keeps the session on the work
(owner, chat, 2026-12-11: "交给 hook 接着推"). `/goal` is not needed for
that. A runtime with no Stop hook (Codex, Pi) has only the words of
"Hand over": they say the same thing as the hook, so the session goes on
there too.

## Why it can work

- The Stop hook acts only on a branch `onus/<sprint>`
  (`hooks/hooks.json`) **[F]**. When `/onus` makes the branch and locks
  the checks, the session cannot stop while a check fails, whoever does
  the work. With a lock it ends with exit 2 at each stop, also when
  `stop_hook_active` is true (`scripts/onus.mjs`, `verify --hook`)
  **[F]**. So a turn that ends right after the lock is not possible: the
  checks fail at the lock. This is why `/onus` goes on with the work.
- The hook lets the session stop at `pass` or `blocked` **[F]**. After 5
  runs with the same state, `onus verify` gives `blocked` ("no
  progress", `NO_PROGRESS`) **[F]**, so the hook cannot hold a session
  for ever.
- `onus verify`, the tamper rules and the gate do not need the writer
  **[F]**.
- So the change is in the skill's text and its files. Two small changes
  in the scripts go with it: "Where acceptance is forced", below.

## What changes

1. `skills/onus/SKILL.md` keeps steps 1 to 4 (branch, workflow, author,
   lock) and the part "The author's brief". A new step, "Hand over":
   - Start no writer. Say the branch, the checks and the command that
     proves done. Then go on with the work, yourself or with the skill
     the person named, until `onus verify <sprint>` prints `pass`, or
     write `acceptance/<sprint>/BLOCKED.md`. The Stop hook holds you to
     this; with no hook, these words do.
   - The rule for the rest of the session: the work is on a branch that
     holds the plan commit (`onus/<sprint>`, or a branch or a worktree
     that another skill makes from it); the work does not change
     `acceptance/<sprint>/`; the work is done only when
     `onus verify <sprint>` prints `pass`.
   - A check that is wrong: whoever does the work never voids it and
     never edits it. Write BLOCKED.md that names it (the hook then lets
     the session stop). A new author subagent, with no context of the
     work, reads the check and BLOCKED.md and decides. Only when it says
     the check is wrong does the session run `onus lock <sprint> --void`
     with its reason and its replacement (revision 14). This and
     `onus lock --add` are the only changes of `acceptance/<sprint>/`.
   - Each later task in the session is accepted in the same way: steps
     1 to 4 for it first (its own `<sprint>`), then the work, then
     `onus verify`.
   - Each task ends with a report: the result line of `onus verify`,
     the path of the evidence, and the page of `onus brief` first in the
     PR body.
2. A new file `skills/onus/omni.md`, beside `SKILL.md` as `writer.md` is.
   It holds steps 5 to 8 of `SKILL.md` as they are in `main` at the start
   of M4 (writer, verify, again, merge; step 7 holds the void words of
   revision 14), with no change of meaning. `SKILL.md` says: when the request starts with
   the word `omni`, do steps 1 to 4, then follow `omni.md` in the place
   of "Hand over".
3. No new skill: one skill, two entries by the first word.
4. "The author's brief" stays in `SKILL.md`: `onus examine` reads it
   from there (`scripts/onus-more.mjs`, `brief`) **[F]**.
5. The text that tells a person how to start: the line of `onus status`
   that names `/onus`, the two READMEs, `docs/reference.md` and the
   skill's description. Each names both entries and says that `/onus`
   changed in 0.24.0.
6. The text of the scripts that names the writer, so that it is true
   for both entries: the message `UNSTARTED` of the Stop hook
   (`scripts/onus-more.mjs`) lists "the writer" as a step, and the next
   step of `onus status` says "continue the writer of …". Each says the
   writer only for `/onus omni`. These are words, not rules of a script.
7. Limits as before: `SKILL.md` 80 lines; `omni.md`, `writer.md` and a
   workflow file 40 lines; `scripts/onus.mjs` 360 lines.

## Where acceptance is forced

Decided by the owner in chat (2026-12-08), after a study of each way
that work can leave a session with no acceptance.

Acceptance is forced only where a person agrees to the Onus flow
(`/onus omni`). `/onus` forces nothing on another skill or on a person.

| Use | What the gate does | What can be missed |
| --- | --- | --- |
| `/onus` with another skill, `require-sprint` off (the default) | It verifies each pull request that brings a lock. A check that fails stops the merge | A later task of the session that has no lock. Only the words of the skill and the Stop hook hold it |
| `/onus omni`, `require-sprint` on | A pull request that changes code must bring a lock | Nothing that merges with no person there |

- The switch is the input `require-sprint` of the gate, as it is today
  **[F]** (`.github/workflows/onus-verify.yml`; `onus ci` in
  `scripts/onus-more.mjs`). It is off by default. A pull request that
  changes only documents does not need a lock **[F]**.
- The switch can be on for the sprint branches only, where the agent
  merges its own pull requests:
  `require-sprint: ${{ startsWith(github.base_ref, 'sprint/') }}`
  **[not measured]**. Then a pull request into `main` needs no lock: the
  person who merges it is the acceptance.
- Why not on for a whole repository: the agent uses the GitHub account
  of the owner, so the gate cannot tell a person from the agent. A rule
  for each pull request is then a cost for each person. The owner did
  not take that.
- Why the gate and not a mark of the session: a mark that the agent
  must add is missed with no sign. A rule at the merge is not.

Two changes in the scripts, for both entries:

1. The Stop hook (`onus verify --hook`, `scripts/onus.mjs`) finds its
   sprint in this order: `$ONUS_SPRINT`; the branch `onus/<sprint>`;
   then each lock in the tree of the head that the trunk does not have,
   that has no evidence with `pass`, and that this session locked. So the
   hook also holds on a branch or a worktree that another skill makes
   from the plan commit. Measured in a fixture: today the hook ends with
   exit 0 on such a branch **[F]**. `hooks/hooks.json` says the new rule.
   - "This session locked": the hook's input names the transcript of
     the session, as it does today for `UNSTARTED` **[F]**. A sprint
     counts when the transcript holds the command `onus lock <sprint>`.
     With no transcript, the hook reads only `$ONUS_SPRINT` and the
     branch. Why: a sprint that a person left on a branch, with no
     `pass`, must not hold every later session on that branch, also a
     session that does not use Onus.
   - More than one such lock: the hook verifies each, and gives the
     result of the first that does not pass or is not `blocked`.
2. `onus ci --require-sprint`, when it fails because there is no sprint,
   prints why and how to repair it (today it prints only
   `ci: fail, 0 sprints` **[F]**). The repair needs no new work: make a branch
   from the base, let the author write the checks, lock, make the plan
   commit, then `git cherry-pick` the commits of the work. Measured in a
   fixture: the gate passes **[F]**.

`docs/reference.md` says: turn `require-sprint` on when the repository,
or its sprint branches, use the Onus flow; keep the bypass list of the
ruleset empty.

## What else must move to `/onus omni`

Each place that measures or builds with the full flow must say
`/onus omni` after M4, or it measures a different thing:

- The sprint prompts after M4 ("Build each with `/onus`").
- The arm `onus` of the proof report (`/onus "<task>"`). Results from
  before and after M4 are not compared.
- The second measure of one request on the owner's computer, when it
  runs after M4.

## Decided

- **Locked checks that read the moved words** (owner, chat,
  2026-12-08). About 100 files under `acceptance/` name `SKILL.md`. A
  check that fails only because the words of steps 5 to 8 moved from
  `SKILL.md` to `omni.md` gets its line in `acceptance/RETIRED.md` with
  the words "owner, chat, 2026-12-08". Each check that fails for any
  other reason gets a line marked "not approved", named first in the
  sprint note.

- **The Stop hook keeps `/onus` on the work** (owner, chat,
  2026-12-11: "交给 hook 接着推"). This takes the place of "the turn ends
  after the lock" (owner, chat, 2026-12-08), which the hook does not
  allow. `/onus` gives the acceptance to other skills and starts no
  writer; the session does the work under the hook. Only `/onus omni`
  starts the writer of Onus. `/goal` is not needed for the loop. Each
  later task in the session is accepted in the same way and ends with a
  report.

## Rules, written now

| What | Result | Then |
| --- | --- | --- |
| A fixture run of `/onus` | A writer subagent starts | M4 is not done |
| `omni.md` against steps 5 to 8 of `main` at the start of M4, line by line | A line changes its meaning | Put the old words back |
| A real run: `/onus`, then a session that writes no code | The Stop hook lets it stop | Fix this first; build nothing more |
| A real run: `/onus` in Claude Code | The words of "Hand over" tell the session to stop while the hook holds it | The words and the hook must say the same; fix the words |
| A fixture: a run of `/onus` meets a wrong locked check | The session voids or edits the check with no new author | "Hand over" fails; fix it first |
| A fixture: a branch that is not `onus/<sprint>`, with a lock that fails, which this session did not lock | `onus verify --hook` ends with exit 2 | M4 is not done |
| A real run: `/onus`, then a second task in the same session | The second task has no lock or no report | The words of "Hand over" fail; fix them first |
| A fixture: a branch that is not `onus/<sprint>`, made from the plan commit, with a locked check that fails, locked in this session | `onus verify --hook` ends with exit 0 | M4 is not done |
| A fixture: `onus ci --require-sprint` on work with no sprint | No line says how to repair it | M4 is not done |

What no script proves, with `require-sprint` off: that a later task of
the session gets its own lock. This is on purpose ("Where acceptance is
forced"). With `require-sprint` on, the gate proves it at the pull
request.

What no script can stop, in each case:

- Work on the same sprint after it passed, with no new check.
  `onus probe` lists the files that no check depends on; it is a report.
- A change of the ruleset with the token of the owner.
- Work that does not go through git, for example a deploy from the
  session.
- A repository with no required status check.

## Other text to bring in line

- `docs/plans/roadmap.md`, "M4 — Ready for outside users", item 28 is
  "One entry, `/onus`". That M4 is not this sprint M4, and item 28 is
  the opposite of this plan. The roadmap says that item 28 is replaced
  by this plan, or its milestone gets another name.

## Not in M4

- An arm of the bench for pstack, and one for pstack with `/onus`.
- Text on how to use Onus with pstack and other skill packs.

These are a candidate for sprint M5, after the numbers of M1 to M4.

Also later:

- The word `late` in the result when the lock came after the work: the
  memory of the gate keeps that it saw the work with no sprint.
- A pull request from a fork fails, and is not skipped, when
  `require-sprint` is on. GitHub counts a skipped job as a success.
- The files that no check depends on, in the reader page.
- A GitHub identity for the agent. Then the gate can tell a person from
  the agent, and `require-sprint` can be on for a whole repository with
  no cost for a person.
- One run of the Stop hook in Codex on a computer.
