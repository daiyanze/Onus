# Plan: two entries, `/onus` and `/onus omni` (sprint M4)

Status: **draft**, 2026-12-08. Asked by the owner in chat (2026-12-08).
Not built. Sprint M4 comes after sprint M3 and ships as 0.24.0. When it
starts, it writes this plan into `assurance-layer.md` as revision 14
(revision 12 is M1 and M2; M3 writes revision 13).
Source: `main` at `88dfa61`, v0.20.0.

## The change

| Entry | What it does | Who does the work |
| --- | --- | --- |
| `/onus "<request>"` | Acceptance only: the branch, the author's checks, `onus lock`, the plan commit. Then the turn ends. It sets a rule for the session: each later task is accepted in the same way, and ends with `onus verify` and a report | Another skill (for example pstack) or `/goal`, in a later turn or beside `/onus` |
| `/onus omni "<request>"` | All that `/onus` does today: the above, and the lead and writer, the continue of the writer, the merge | The writer subagent of Onus |

`/onus` says what "done" is and proves it. It works with other skills
and does no work itself. `/onus omni` also does the work.

With `/goal`: a person who gives `/goal` and `/onus` together wants the
work to go on. `/onus` locks the checks, and the goal keeps the session
on the work until `onus verify` passes. The loop comes from `/goal`, not
from Onus.

## Why it can work

- The Stop hook acts only on a branch `onus/<sprint>`
  (`hooks/hooks.json`) **[F]**. When `/onus` makes the branch and locks
  the checks, the session cannot stop while a check fails, whoever does
  the work.
- `onus verify`, the tamper rules and the gate do not need the writer
  **[F]**.
- So the change is in the skill's text and its files. No rule of a
  script changes.

## What changes

1. `skills/onus/SKILL.md` keeps steps 1 to 4 (branch, workflow, author,
   lock) and the part "The author's brief". A new step, "Hand over":
   - Do not start the work. Say the branch, the checks and the command
     that proves done, then end the turn. When a goal (`/goal`) is set
     in the session, go on with the work under the goal.
   - The rule for the rest of the session: the work is on
     `onus/<sprint>`; nobody changes `acceptance/<sprint>/`; the work is
     done only when `onus verify <sprint>` prints `pass`.
   - Each later task in the session is accepted in the same way: steps
     1 to 4 for it first (its own `<sprint>`), then the work, then
     `onus verify`.
   - Each task ends with a report: the result line of `onus verify`,
     the path of the evidence, and the page of `onus brief` first in the
     PR body.
2. A new file `skills/onus/omni.md`, beside `SKILL.md` as `writer.md` is.
   It holds steps 5 to 8 of today (writer, verify, again, merge), with
   no change of meaning. `SKILL.md` says: when the request starts with
   the word `omni`, do steps 1 to 4, then follow `omni.md` in the place
   of "Hand over".
3. No new skill: one skill, two entries by the first word.
4. "The author's brief" stays in `SKILL.md`: `onus examine` reads it
   from there (`scripts/onus-more.mjs`, `brief`) **[F]**.
5. The text that tells a person how to start: the line of `onus status`
   that names `/onus`, the two READMEs, `docs/reference.md` and the
   skill's description. Each names both entries and says that `/onus`
   changed in 0.24.0.
6. Limits as before: `SKILL.md` 80 lines; `omni.md`, `writer.md` and a
   workflow file 40 lines.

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

- **`/onus` does not do the work** (owner, chat, 2026-12-08). It gives
  the acceptance to other skills. Only `/onus omni` goes on with the
  work. With `/goal` and `/onus` together, the goal goes on with it.
  Each later task in the session is accepted in the same way and ends
  with a report.

## Rules, written now

| What | Result | Then |
| --- | --- | --- |
| A fixture run of `/onus` | A writer subagent starts | M4 is not done |
| `omni.md` against steps 5 to 8 of today, line by line | A line changes its meaning | Put the old words back |
| A real run: `/onus`, then a session that writes no code | The Stop hook lets it stop | Fix this first; build nothing more |
| A real run: `/onus`, then a second task in the same session | The second task has no lock or no report | The words of "Hand over" fail; fix them first |

What no script can prove: that a later task on a branch that is not
`onus/<sprint>` keeps the rule. The Stop hook acts only on such a
branch. Only the words of the skill hold it there.

## Not in M4

- An arm of the bench for pstack, and one for pstack with `/onus`.
- Text on how to use Onus with pstack and other skill packs.

These are a candidate for sprint M5, after the numbers of M1 to M4.
