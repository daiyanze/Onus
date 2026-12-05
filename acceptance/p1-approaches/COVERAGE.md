# Coverage of p1-approaches

- not verified: Each new rule in a script has a test. (Check 4 sees at least one passing test with "approach" in its name; it cannot see that each new rule has its own test.)
- not verified: `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`. (Check 4 counts the lines and finds approach code in `onus-more.mjs`; it cannot see that no other new code went elsewhere.)
- not verified: No new skill, no new dependency. (Check 4 compares the skill folders and the `package.json` dependency lists with a copy taken before the work; it does not look at imports.)
