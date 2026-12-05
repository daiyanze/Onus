Repository: daiyanze/Onus, branch from `main`. Write revision 8 of
`docs/plans/assurance-layer.md` and open one PR to `main`. Do not merge.
Change no skill and no script in this PR. Follow `AGENTS.md` and the
document rules of the repository (Simplified Technical English).

Reason for the revision: a comparison with pstack's playbooks
(`cursor/plugins` at `a0ddd1a`, folder `pstack/skills/poteto-mode/`)
found five gaps. Read that folder first: `SKILL.md`, and the playbooks
`bug-fix`, `refactoring`, `investigation`, `perf-issue`, `prototype`,
and the skill `figure-it-out`.

Write into the section "Approaches" and the table "Not in the core",
and add "Revision 8 (owner, chat, 2026-12-05)":

1. Entry (gap 1). Addition 9 is built first, as it is written now.
2. Compose (gap 4). An approach file gets an optional line
   `Uses: <name>, <name>`, 2 names at most. The author also gets the
   `Proof` part of each named approach. The writer opens only the one
   approach. The file check refuses a name that is not in the index,
   and a `Uses` chain of more than one level.
3. Reply (gap 5). A workflow gets a fifth part, `Reply`: the lines of
   the final report in the chat, 6 lines at most, the result first.
   `Note` stays for the PR body. The 40-line limit stays.
4. Depth (gap 3). Three approaches: `root-cause` (reproduce on the real
   surface, cut the cause in half with runtime evidence, the failing
   check lands before the fix), `refactor` (behaviour does not change:
   the checks pass at the plan commit and at the head), `investigate`
   (the result is a finding with its evidence, no code change).
5. Cover (gap 2). Two approaches: `perf` (say what limits the number
   before the measure; the check compares against a recorded baseline)
   and `prototype` (2 or 3 small versions, one kept, the others
   deleted). One fallback, `no-fit`: when no workflow fits, the writer
   makes `.onus/workflows/<name>.md` from `TEMPLATE.md`, `onus workflow`
   must accept it, and the plan commit holds it.
6. Not taken, each with its reason: the PR, merge, babysit, session and
   worktree playbooks (the script and the sprint flow hold them);
   forensics, eval, hillclimb, visual parity (no real use yet).
7. For each approach, the `Proof` part is new work: pstack states no
   proof. Take only the order of the steps from pstack. Copy no text.
8. Sprints P1 to P4 in the section "Sprints and issues", each small
   enough to test from a phone:
   P1 entry · P2 `Uses` and `Reply` · P3 depth · P4 cover.
9. Limits: `scripts/onus.mjs` stays at 360 lines; new code goes to
   `scripts/onus-more.mjs`. No new dependency. No new skill.

Report in Chinese, 5 lines at most: the PR link, and each choice you
made that this prompt left open.
