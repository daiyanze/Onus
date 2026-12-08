Sprint M2 of docs/plans/assurance-layer.md, revision 12, part C, item 4 (issue #354). Base branch: sprint/M2.

4. A finding that is not kept. `onus examine <sprint> --drop "<the finding in one line>" --why <word>` adds one line to `evidence/<sprint>/examine.md`. The words:
   - `not-true`.
   - `no-check`: true, and no check can fail for it.
   - `out-of-request`.
   The workflow `examine` says: each finding that is not kept gets such a line. `examine.md` has 40 lines now, so the words take the place of other lines.

Also:
- `onus examine <sprint> --drop` three times, one for each word, gives three lines in `examine.md`. A word that is not one of the three is refused.
- No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer; `skills/onus/workflows/examine.md` stays at 40 lines. No new skill, no new dependency.
