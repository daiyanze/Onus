Grant (2026-12-15): "按顺序来" — build Onus #459 last, after the risk list (#456). The issue:

Skill text, checks and rules only grow unless pruned. A rule is born only when the same issue shows in 2+ PRs and can be seen from a diff; rules are tidied on a routine; flaky tests are never skipped, slept or retried.

- Flaky policy in the onus skill (text only): a check or test that fails then passes with no change is not retried or slept; find the cause, or void it with `onus void --replace` / retire it with a reason.
- Rule birth: a RISKS.md item needs 2 PRs/issues as `from:` and a diff trigger.
- Pruning: `onus risks --stale` lists items that have not fired in N merged PRs; a monthly review removes them.
- Cost: about 0 per Onus run.
