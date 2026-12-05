# Coverage of w1-plan

- not verified: Change no skill and no script. (Check 1 compares skills/ and scripts/ with origin/sprint/W1, or sprint/W1 or 6b72c11 when that ref is not fetched, in the working tree; it cannot see the PR itself.)
- not verified: The design (already agreed; write it as "Revision 9 (owner, chat, 2026-12-06)" in `docs/plans/assurance-layer.md`, in a section "The lead and the writer"), points 1 to 8. (Checks 2 to 9 read the section for the request's own terms in one paragraph or table row; they cannot judge that a sentence means what the request means, or that the plan holds no contradiction with its earlier text.)
- not verified: 7. ... test this rule before the others. ... `onus tokens` prints a `Lead` row when it has tokens. (Check 8 reads that the plan states it; this PR changes no script, so no check can run `token-audit.mjs` or `onus tokens` on it.)
- not verified: 8. No change: `workflows/sprint.md`, `scripts/onus.mjs` (360 lines), `hooks/`. `SKILL.md` stays at 80 lines at most. (Check 9 reads that the plan states it and that the files hold now; it cannot hold the later sprint that builds the design.)
