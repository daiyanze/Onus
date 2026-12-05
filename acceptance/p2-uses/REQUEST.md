Sprint P2, part 1: compose (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Compose").

- An approach file can have one optional line, `Uses: <name>, <name>`, with 2 names at most.
- The author gets the `Proof` part of the approach and of each name in `Uses`. The writer opens only the one approach and copies only its `Steps`. `skills/onus/SKILL.md` says so.
- `onus workflow <file>` refuses an approach file with a `Uses` name that is not in the index (`.onus/approaches/INDEX.md` of the project, then the shipped `skills/onus/approaches/INDEX.md`), with more than 2 names, or with a named approach that has a `Uses` line of its own (one level at most).

Rules for this work:
- Each new rule in a script has a test. `npm run check` passes.
- `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`.
- No new skill, no new dependency.
