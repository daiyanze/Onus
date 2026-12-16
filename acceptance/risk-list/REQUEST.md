Grant (2026-12-15): "按顺序来" — build Onus #456 after #455. Default-on only after the onus-test eval (#458) shows a gain. The issue:

Hidden requirements (the ones the request does not say) are where a lone agent goes wrong. A checklist whose items fire from the diff asks only the questions that apply.

- `acceptance/RISKS.md` (project-owned, read from the base branch like the gate): each line has a trigger (a path glob or a diff regex), a question, and the PRs/issues it came from.
- `onus risks <sprint>` (script, 0 model tokens) matches triggers against the work diff and prints only the fired items. The agent answers each one before verify: a new check (`lock --add`) or a `none` line with the reason. The report lists fired items and answers.
- Starts empty; items come from rule extraction (#459), not invented.
