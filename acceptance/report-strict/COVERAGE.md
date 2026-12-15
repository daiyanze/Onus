# Coverage: report-strict

- What changed with `name()`, a source path or "middleware" is a fault; a visible result (with `--flag`, a route, README.md) is not | check 1-what-changed.mjs
- a Choices item about push, PR, a remote or --confirm is a fault | check 2-choices.mjs
- a Choices item that names a voided check is a fault | check 2-choices.mjs
- `Next: none when pass` is a fault; `Next: none` is not | check 2-choices.mjs
- the other faults and limits of --check stay | test scripts/onus.test.mjs (npm test)
