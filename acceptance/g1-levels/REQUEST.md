Plan `docs/plans/assurance-layer.md`, revision 10, "The surface and the levels", items 4 and 5 only, as revision 11, part F, says.

1. Each new check states one level in its first lines: `surface`, `test` or `structure`. These are the three proofs of the author's brief. The author's brief in `skills/onus/SKILL.md` says so, and `SKILL.md` stays at 80 lines at most.
2. `onus lock` refuses a new check with no level, with a line that names the check. This holds at `onus lock <sprint>` and at `onus lock <sprint> --add <file>`.
3. A lock made before this rule stays valid. The lock chain of sprint N1 holds for an old lock that gets a new check with a level by `--add`: `onus verify` gives no tamper for it.
4. Next to the result line, the evidence gives the count of each level and the words "stated by the author". When each check is a `structure` check, the first part of the evidence says so.
5. `.onus/surface.md` and `onus surface` are not built.

The checks of this request state their own level too. The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; `scripts/onus.mjs` stays at 360 lines at most. Each new rule has a test in `scripts/`.
