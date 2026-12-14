Grant (2026-12-14): "我最需要的是 报告 和 agent 能够按照模板来提供有效信息。我们来按照你的建议进行修改。"

The agreed change for `onus report` (first PR; the cost cuts of the skills come after it):

(1) More facts filled by the script, so that the agent writes less and the report is true:
  - the facts line ends with the size of the work: ` · <n> file(s) +<added> -<deleted>`, from the plan commit to the work tree, without `acceptance/` and `.onus/`;
  - a new script section `What the checks prove:` after `What changed` (pass and fail) and after `Needs you` (blocked and capped): one line for each live check, `- <the last output line of the check>` when it passes, `- FAIL <file>` when it does not.
(2) `onus report` and `--check` do not run the checks again when the last `onus verify` passed on the same work (same work tree, HEAD, lock and BLOCKED.md): they take its result. Else they run verify as now (no run log line, no BLOCKED.md).
(3) `onus report <sprint> --check <file> --body` prints the PR body when the report has no fault: the filled report, a blank line, then `<details><summary>onus verify</summary>`, a blank line, the report of `onus verify`, `</details>`. With a fault it prints the faults and exits 1, as now. USAGE names `--body`.
(4) `--check` refuses filler: a slot with a praise word (successfully, seamlessly, robust, comprehensive, elegant, 成功地, 完美, 圆满) is a fault that names the word; `What changed` that is only `none`, `n/a`, `-` or `无` is a fault.
