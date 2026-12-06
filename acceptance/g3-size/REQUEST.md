Plan `docs/plans/assurance-layer.md`, revision 10, "Status, size and records", item 3.

`onus verify` writes one line in the evidence: the lines added, the lines removed and the files changed between the plan commit and the head. Files in `acceptance/` and `evidence/` are not counted. There is no limit: the line changes no result. The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; `scripts/onus.mjs` stays at 360 lines at most. Each new rule has a test in `scripts/`.
