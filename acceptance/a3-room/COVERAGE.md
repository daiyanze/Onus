# Coverage: a3-room

What no check of this sprint proves.

- not covered: `onus ci` and each later command (`tokens`, `note`, `spec`, `workflow`) are in `scripts/onus-more.mjs`; `onus.mjs` hands them the command line. (`ci` has a check; `tokens`, `note`, `spec` and `workflow` do not exist yet.)
- not covered: No behaviour changes. (No check here; the locked checks of the earlier sprints hold it.)
- not covered: `node scripts/onus.mjs ci --base <ref>` works as before: the checks of `acceptance/a1-ci`, `a2-plan-proof` and `a2-no-skip` pass. (Those checks pass before the work, so they cannot be locked here; run `onus verify` for each of the three sprints.)
- not verified: `onus-verify.yml` and `npm run plugin` take both files. (A text check of the workflow and of the `plugin` script; no workflow runs and no archive is built.)
