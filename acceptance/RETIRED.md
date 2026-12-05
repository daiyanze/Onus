# Retired checks

The CI step "Each locked check of each sprint still passes" skips each
check below. A check is retired only when it holds for its own PR alone.
`onus ci` still verifies its sprint when a PR touches it. The owner
approved each line.

- acceptance/plan-r8/1-revision-8.mjs: it fails when any file under `skills/` or `scripts/` differs from 92bf6a4; that limit was for PR #252 alone (owner, 2026-12-05).
