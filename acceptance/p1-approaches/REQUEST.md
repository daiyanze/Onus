Sprint P1, part 1: the approach files (addition 9 of `docs/plans/assurance-layer.md`, section "Approaches").

- `skills/onus/approaches/INDEX.md`: one line for each approach, its name and its `When`.
- `skills/onus/approaches/text-to-checks.md`, as the plan writes it.
- `onus workflow <file>` also checks an approach file: five parts (`When`, `Steps`, `Proof`, `Do not`, `Source`), 60 lines at most, a `Proof` that names at least one check that can fail.

Rules for this work:
- Each new rule in a script has a test. `npm run check` passes.
- `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`.
- No new skill, no new dependency.
