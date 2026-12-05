Sprint P3, part 1: the approach `root-cause` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover").

- `skills/onus/approaches/root-cause.md` has the five parts of an approach (`When`, `Steps`, `Proof`, `Do not`, `Source`) and 60 lines at most. `onus workflow` accepts it.
- `When`: a defect whose cause is not known.
- `Steps`, in this order: reproduce the defect on the real surface; list the possible causes; cut the set in half each pass with runtime evidence (a log line, a value read while the code runs) until one cause is left; a failing check on the first place that went wrong, added with `onus lock --add` before the fix; the smallest fix at that place; the same surface again.
- `Proof`: a check on the reported surface fails at the plan commit with the reported symptom, not with a setup error (`onus lock --symptom`), and passes at the head. `findings/<sprint>.md` names the cause, the command and the output line that showed it, and each cause that was dropped with the evidence that dropped it; a check reads that file. A check on the first place that went wrong, so that a guard around the symptom does not pass.
- `Do not`: the parts of the source that are not taken, each with its reason. `Source`: pstack `bug-fix` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. No text of the source is copied.
- `skills/onus/approaches/INDEX.md` has one line for the approach: its name and its `When`.
- `skills/onus/workflows/bugfix.md` names this approach, and stays at 40 lines at most.

Rules for this work:
- `npm run check` and `npm test` pass.
- `scripts/onus.mjs` stays at 360 lines at most.
- No new skill, no new dependency.
