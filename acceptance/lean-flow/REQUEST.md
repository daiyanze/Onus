Grant (2026-12-14): "我最需要的是 报告 和 agent 能够按照模板来提供有效信息。我们来按照你的建议进行修改。"

The agreed cost cuts, on top of sprint report-facts (the report keeps all its rules):
(1) Fewer new checks: a check only for new behaviour; an old behaviour that a project test covers is a `test` line in COVERAGE.md with no check; one check can prove several requirements on one user path. The scratch implementation (checks skill step 5) only for a check that asserts a value that you computed yourself.
(3) One verify run: while working, run single check files and the tests near the change; run `onus verify` once when they pass, not after each change (the Stop hook runs it at the stop). The auto worker prompt says the same.
(4) One wrap-up step: the onus skill (Deliver), the ship skill and the auto skill make the PR body with `onus report <sprint> --check <file> --body`, not by hand. Shorter skill text.
(2, cheaper model for the checks) comes in a separate sprint, so that onus-test can measure it alone.
