# Coverage of p1-call

- not verified: Step 2 of `skills/onus/SKILL.md` also reads the index (`skills/onus/approaches/INDEX.md`). (Check 1 reads the text of the skill; it cannot see an agent read the index.)
- not verified: A line fits: the author gets the `Proof` part with the brief, the writer copies the `Steps` into the task list. (Check 1 reads the skill's text; it cannot see what a subagent is given or what lands in a task list.)
- not verified: No line fits: no approach. (Check 1 reads the skill's text; it cannot see that an agent takes no approach.)
- not verified: A project's own: `.onus/approaches/`, read before the shipped ones. (Check 2 proves that `onus lock` accepts a project's own approach; the order of reading is seen only in the skill's text.)
- not verified: Each new rule in a script has a test. (Check 4 sees at least one passing test on the approach in the lock or the evidence; it cannot see that each new rule has its own test.)
- not verified: `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`. (Check 4 counts the lines and finds approach code in `onus-more.mjs`; it cannot see that no new code went elsewhere.)
