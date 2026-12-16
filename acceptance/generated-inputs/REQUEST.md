Grant (2026-12-15): "按顺序来" — build Onus #455 after #458 and #457. The issue:

Checks today use inputs that the same agent picked, so a check can share the agent's reading of the request. Generated inputs and an old-system oracle test inputs nobody picked.

- checks skill: for a requirement of the form "for every input X holds" (round trip, invariant, idempotent, same result as the naive version), write a property check: a seeded random loop in plain node (no new dependency; fast-check/Hypothesis only when the project already has it), a few hundred inputs, print the seed on fail.
- For "must not change" requirements (refactor, migration): a differential check that runs the base commit and the work on the same inputs in a temp copy and compares output, with a written list of intended differences.
- COVERAGE.md kind stays `check`; the lock and tamper rules do not change.
- Cost: only on tasks with such a requirement; the generated inputs run as a script, 0 model tokens.
