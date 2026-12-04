# Coverage: a5-removes

Criterion 3 ("A sprint locked with no `--removes` gives tamper for a deleted
test file, as before") holds today, so it has no check of its own: it is the
first step of `1-removed-test-passes.mjs` and must stay true there. The checks
are numbered by criterion: 1, 2 and 4.

- not covered: `onus lock <sprint> --removes <path>` (more than one time): no check gives `--removes` two times.
- not covered: the plan says that the files under these paths go away: no check asks what verify gives when the files under a path stay.
- not covered: and the paths cannot change after the lock: check 4 adds a path; no check removes or changes one.
- not covered: The evidence prints the paths above the results, so the owner sees what the plan gave up: checked in the evidence of a pass only, not of a fail or a tamper.
- not covered: Plan: `docs/plans/assurance-layer.md`, "Keep, shrink, replace, remove": no check reads the plan.
