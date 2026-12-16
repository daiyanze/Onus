# Coverage: prune-rules

- `onus risks --stale [--last <n>]` lists the items of acceptance/RISKS.md that fire in none of the last n commits of the first-parent history (default 50), and not the items that fire | check 1-stale.mjs
- it also lists each item whose `from:` names fewer than two PRs or issues | check 2-weak.mjs
- it needs no sprint and exits 0 (a report) | check 1-stale.mjs
- the onus skill says: a check or test that fails, then passes with no change, is not run again until it passes, not given a sleep and not skipped; find the cause, or void it with --replace or retire it with a reason | check 3-flaky.mjs
- README names `--stale`, the two-refs rule and a routine review | check 4-docs.mjs
- onus risks <sprint> does not change | test scripts/onus.test.mjs (npm test)
