Build issue #348 of daiyanze/Onus: plan revision 12, part B, item 5 (`docs/plans/assurance-layer.md`).

5. The words of the skill. Step 5 of `skills/onus/SKILL.md`: start the writer in the foreground, or start it and end the turn; the runtime gives its report. Do not poll with `sleep`. The author's brief (in `SKILL.md`): a check does not run the whole test command of the project; `--tests` runs it. `SKILL.md` has 80 lines now and stays at 80 lines or fewer, so these words take the place of other lines.

No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.
