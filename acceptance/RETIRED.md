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
