Sprint P2, part 2: reply (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Reply").

- A workflow has a fifth part, `Reply`, after `Note`: the lines of the final report in the chat, 6 lines at most, the result line of `onus verify` first. `Note` stays: it is for the PR body. A workflow is still 40 lines at most.
- `TEMPLATE.md`, `feature.md`, `bugfix.md`, `examine.md` and `sprint.md` in `skills/onus/workflows/` get their `Reply` part.
- `onus workflow <file>` refuses a workflow with no `Reply`, a `Reply` of more than 6 lines, or a `Reply` that does not start with the result.
- Step 8 of `skills/onus/SKILL.md` reports with the `Reply` part of the workflow.

Rules for this work:
- Each new rule in a script has a test. `npm run check` passes.
- `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`.
- No new skill, no new dependency.
