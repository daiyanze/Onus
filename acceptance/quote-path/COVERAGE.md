# Coverage: quote-path

Checks 1 and 2 drive `node scripts/onus.mjs lock` and `verify` on a fixture repository with core.quotePath=true set
in the repository. The reported symptom, `test file deleted`, is in the failing output of checks 1 and 2 before the fix.

- not covered: Cause: git quotes non-ASCII paths in its name listings (core.quotePath), and the scripts read the quoted text as a path. (a cause, not a behaviour; the checks prove the behaviour, not the form of the fix)
- not covered: Fix: every place where the scripts of Onus (scripts/onus.mjs, scripts/onus-more.mjs, scripts/onus-probe.mjs) read file paths from git must get the real path, also for paths with spaces, quotes or non-ASCII characters, whatever the user's git config says. (checks 1 and 2 drive only the `test file deleted` rule of `onus verify`, with names holding non-ASCII characters, a space and double quotes; the other git reads are not driven: `the plan commit holds work`, `test mark added`, work before the plan commit, the changed-files and size reads of onus-more.mjs, `onus probe` in onus-probe.mjs, `onus status`; and only core.quotePath is varied, no other git setting)
