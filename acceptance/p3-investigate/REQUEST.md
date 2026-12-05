Sprint P3, part 3: the approach `investigate` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover").

- `skills/onus/approaches/investigate.md` has the five parts of an approach (`When`, `Steps`, `Proof`, `Do not`, `Source`) and 60 lines at most. `onus workflow` accepts it.
- `When`: a question; the result is a finding, no code change.
- `Steps`, in this order: state the question; trace the code; run what answers the question; write the finding with its evidence in `findings/<sprint>.md`.
- `Proof`: the finding is `findings/<sprint>.md`. Each claim in it has a command and a line that the command prints. One check runs each command again and finds the line, and the same check fails when the diff from the plan commit touches a path outside `findings/` and `evidence/`. The file says why one check holds both: the diff rule alone passes at the plan commit, and a check must fail there.
- The file gives the form of a claim, so that the author and the writer agree: `- claim:`, then `command:` and `prints:` on the lines below it.
- `Do not`: the parts of the source that are not taken, each with its reason. `Source`: pstack `investigation` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. No text of the source is copied.
- `skills/onus/approaches/INDEX.md` has one line for the approach: its name and its `When`.

Rules for this work:
- `npm run check` and `npm test` pass.
- `scripts/onus.mjs` stays at 360 lines at most.
- No new skill, no new dependency.
