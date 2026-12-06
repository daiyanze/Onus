Plan `docs/plans/assurance-layer.md`, revision 10, "The examination at sprint end", items 1, 4 and 6, as revision 11, part F, changes them.

1. The workflow `examine` (`skills/onus/workflows/examine.md`) takes the diff that its caller names: one request, or a whole sprint branch.
2. The workflow `sprint` (`skills/onus/workflows/sprint.md`) calls `examine` one time, on the diff of the whole sprint branch, before the sprint PR.
3. The examiner reads the report of `onus probe` first, when there is one.
4. When `ONUS_EXAMINER` is set, the examiner starts as that shell command and not as a subagent. The prompt is in `$ONUS_PROMPT`. A script starts it, so that the evidence of the examine run names how the examiner was started (the command, or "subagent"). Onus names no model.
5. A finding that is kept becomes a new check of the request: the examiner writes it and `onus lock <sprint> --add <file>` adds it. The lock chain of sprint N1 then refuses a change of that added check.
6. Each workflow file stays at 40 lines at most (`sprint.md` has 40 now, `examine.md` 39), so the new step takes the place of other lines. The part `Examined` of the sprint note and the count to 10 sprints are not built.
7. In a fixture repository, the examine step with `ONUS_EXAMINER` set to a script that writes one failing check: the check is added, and a later change of that check gives tamper.

The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; `scripts/onus.mjs` stays at 360 lines at most. Each new rule has a test in `scripts/`.
