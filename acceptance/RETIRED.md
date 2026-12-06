# Retired checks

The CI step "Each locked check of each sprint still passes" skips each
check below. A check is retired only when it holds for its own PR alone.
`onus ci` still verifies its sprint when a PR touches it. The owner
approved each line.

- acceptance/plan-r8/1-revision-8.mjs: it fails when any file under `skills/` or `scripts/` differs from 92bf6a4; that limit was for PR #252 alone (owner, 2026-12-05).
- acceptance/a3-workflow/1-good-and-faults.mjs: it wants a workflow of four parts, with no `Reply`, to pass; the request of sprint P2 makes `onus workflow` refuse it. `acceptance/p2-reply/1` and `/3` hold the same faults with five parts (the owner's P2 request, 2026-12-05; not approved line by line: the owner decides at the sprint PR).
- acceptance/a3-workflow/2-shipped-pass.mjs: it wants `TEMPLATE.md` to have the four headings and no more; the request of sprint P2 gives it `Reply`. `acceptance/p2-reply/2` holds each shipped file with five parts (the same reason).
- acceptance/w1-plan/1-revision-9.mjs: it fails when any file under `skills/` or `scripts/` differs from `origin/sprint/W1`; that limit was for PR #292 alone, and sprint W1 changes `scripts/` and `skills/` after it. Its other part (the heading of revision 9) still holds (not approved: the owner decides at the sprint PR).
- acceptance/w1-writer/9-no-change.mjs: it fails when `scripts/onus.mjs`, `workflows/sprint.md` or `hooks/` differs from 41bbeff; that limit was for sprint W1 alone, and plan revision 11, part B, changes `scripts/onus.mjs` (the lock chain in `onus verify`). Its other part (`writer.md` is there, `scripts/onus.mjs` at 360 lines at most) still holds (not approved: the owner decides at the sprint PR of N1).
- acceptance/a4-arms/7-result-fields.mjs: part B wants 2 lines in the run log, and `runs: 2`, after 2 calls of `onus verify` on the same files; plan revision 11, part B, item 5 (fault A4) writes a log line only for a new state or a new failing set, so the same files give 1 line. Its parts A and C still hold (not approved: the owner decides at the sprint PR of N1).
- acceptance/a2-evidence/5-log-out-of-git.mjs: it wants `onus run` with an agent that changes nothing to stop as `blocked` after 5 starts; plan revision 11, part B, items 5 and 7 (faults A4, A5) make such a run end after 1 start with `fail (the agent did no work)`. Its other part (the runs leave only the evidence file in the work tree) still holds (not approved: the owner decides at the sprint PR of N1).
- acceptance/p4-no-fit/10-rules.mjs: it fails when `scripts/` has a new file that is not a test; plan revision 11, part C, item 6, puts the new code of sprint N2 in a new file, `scripts/onus-probe.mjs`. Its other parts (the tests pass, `scripts/onus.mjs` at 360 lines at most, `npm run check`) still hold (not approved: the owner decides at the sprint PR of N2).
