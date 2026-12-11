The owner's request (Grant, project chat, 2026-12-10), after the proof-v1 pilot on 0.23.0. Base branch: main.

Give a locked check a way to be voided. In the pilot, all 4 failures of the onus arm had one cause: the author wrote a wrong assertion into a locked check (A08: a POST keeps the client id, which json-server does not do; T3: pages === 26, the old off-by-one). Nothing could correct it: an edit is tamper, and `onus lock --add` refuses a corrected check because it passes at the head. So the writer wrote BLOCKED.md (a false block) or kept the bug to satisfy the check (a false done).

Wanted:
1. `onus lock <sprint> --void <file> --reason "<text>"` voids one locked check. Optional `--replace <new file>` adds the corrected check in the same step.
2. A void needs a reason: one line, not empty. No reason: refused, and the lock does not change.
3. Only a locked check that fails now can be voided. A check that passes now needs no void: refused. A check that is voided already: refused.
4. The replacement is a new check file of the sprint. It must fail at the plan commit: run it in a clean copy of the plan commit that holds the sprint folder as the work tree has it. It need not fail at the head. When the voided check states a level, the replacement must state the same level or a stronger one (surface, then test, then structure). Else: refused, and the lock does not change.
5. The void is recorded in the lock, with the file, the reason and the replacement. The lock chain keeps it: a later version of the lock that removes or changes a void is tamper. The voided check file stays, with its hash; a change to it is still tamper.
6. `onus verify` does not run a voided check and does not count it. It runs the replacement. The evidence has a part "Voided checks": one line for each void, with the file, the replacement (or "no check replaces it") and the reason.
7. The reader page, `onus brief <sprint>`, shows each void under "Look at these". A sprint with a void is never "passed, safe to merge".
8. `onus ci` does not run a voided check, also not in the copy of the plan commit, and proves again that each replacement fails at the plan commit. A replacement that passes there is tamper.
9. The writer must not void a check to get past the gate. The writer's brief says: a check that you think is wrong stays; do not change the work to satisfy a wrong check; write BLOCKED.md that names the check and why it is wrong. The skill says what the lead does then: a new author subagent, with no writer context, reads the request, the check and the writer's words, and decides. The check stays, or the author writes the replacement and its reason, and the lead runs `onus lock --void`. The writer never runs `--void`.

Also:
- Keep each tamper guarantee that holds now. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency. Do not change protected paths (AGENTS.md).
- Document the new flag in docs/reference.md, and add a short revision to docs/plans/assurance-layer.md. Documents are in English, ASD-STE100 style, short.
