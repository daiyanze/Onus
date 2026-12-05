Sprint P3, part 2: the approach `refactor`, and `onus lock --keep` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover").

- `skills/onus/approaches/refactor.md` has the five parts of an approach (`When`, `Steps`, `Proof`, `Do not`, `Source`) and 60 lines at most. `onus workflow` accepts it.
- `When`: the structure changes, the behaviour must not.
- `Steps`, in this order: pin the behaviour with checks; name the target shape; delete before adding (dead code first); move in small steps, each with the checks green.
- `Proof`: behaviour checks that pass at the plan commit and at the head; one structure check, the reason for the refactor, that fails at the plan commit; the project's test count does not fall. The file says that this is the one case where a check does not fail first.
- `Do not`: the parts of the source that are not taken, each with its reason. `Source`: pstack `refactoring` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. No text of the source is copied.
- `skills/onus/approaches/INDEX.md` has one line for the approach: its name and its `When`.
- `onus lock <sprint> --approach refactor --keep <file>` locks a check that passes now. `--keep` can be given more than one time. `LOCK.json` marks each kept check.
- `onus lock` refuses `--keep` with no approach or with an approach that is not `refactor`; for a file that is not a check of the sprint; when the kept check fails now; and when each check is kept (one check must fail now). A check with no `--keep` must still fail now.
- `onus verify`: a kept check must pass at the head, like each other check. A kept check that changed after the plan commit is tamper.
- `onus ci`: a kept check must pass in a clean copy of the plan commit; when it fails there, the result is tamper. Each other check must fail there, as before.

Rules for this work:
- Each new rule in a script has a test. `npm run check` and `npm test` pass.
- `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`.
- No new skill, no new dependency.
