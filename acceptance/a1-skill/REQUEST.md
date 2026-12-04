Issue #129: Skill `onus` and the workflow `feature`.

What:
- `skills/onus/SKILL.md`, 80 lines at most: a subagent with no writer context writes the checks; `onus lock`; the plan commit; the writer builds; `onus verify`; the evidence goes in the PR.
- `skills/onus/workflows/feature.md`, 40 lines at most, four parts: When, Proof, Steps, Note.

Owner's additions:
- The skill holds steps only. A rule that `onus verify` already holds is not written again in the skill.
- The checks are written by a subagent with no writer context; the writer never writes the checks.

Done when:
- One real request in `onus-test` goes from `/onus` to a merged PR with its evidence, with no person in the run.
- The skill holds steps only: a rule that `onus verify` holds is not written again in the skill.
- `npm run check` passes with the new skill.

Not in this issue: `bugfix`, `examine`, the spec survey, the sprint note, removal of the old skills.
