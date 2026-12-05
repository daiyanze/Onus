# Coverage of p1-opened

- not verified: `onus tokens` prints the count of times each approach and each skill file was opened. (Check 1 counts `Read` calls in Claude Code transcripts on a fixture `skills/`. A skill loaded with the `Skill` tool, a file shown with `cat` in Bash, an approach of a project's own `.onus/approaches/`, and skill files installed outside the repository are not in the fixture.)
- not covered: Each new rule in a script has a test. (No check reads the project's tests for the new rule.)
- not covered: `npm run check` passes. (It passes before the work, so a check of it cannot fail now.)
- not covered: `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`. (Holds before the work: 360 lines today.)
- not covered: No new skill, no new dependency. (Holds before the work.)
