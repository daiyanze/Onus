Issue #125: One required status that refuses a merge.

What: The status of `onus-verify.yml` is the one required status for a merge into a sprint branch and into `main`.

Done when:
- The README section "Setup" names the one setting the owner makes (a ruleset with the required status).
- In `onus-test`, a PR with a failing `onus verify` cannot be merged.

Facts for the checks:
- The status comes from a caller workflow whose job is named `onus` and that calls the reusable workflow `onus-verify.yml`, whose job is named `verify`. GitHub names that status `onus / verify`.
- The "Setup" section must: name that status as GitHub shows it; say that the setting is a ruleset (or branch protection) with a required status check; name the branches it covers (the sprint branches and `main`); and show the caller workflow a project adds (a file under `.github/workflows/` that runs on `pull_request_target` and uses `daiyanze/Onus/.github/workflows/onus-verify.yml`).

Not in this issue: the ruleset of this repository's `main` (#126, the owner).
