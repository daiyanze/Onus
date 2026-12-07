# Coverage: m1-replay

- not verified: For each sprint in the history: make a copy of the commit that first holds its evidence; put the work of the sprint back to its plan commit (as `onus probe` takes it); run the test command of its lock one time. (No check re-runs the replay: checks 1 and 2 see the list of sprints and a result for each, not how the result was made.)
- not verified: the count whose removed work the test command of the time sees (red), the count that it does not see (green). (Check 2 proves the counts agree with the note's own sprint-by-sprint results; that each result is true needs the replay again.)
- not verified: and the minutes. (Check 3 sees a number greater than 0, not the time the replay took.)
- not verified: A measure, no new command and no new rule. Change no rule from these numbers. (Check 4 proves no script, skill, workflow or rule file changes in this work; a later change by the owner is out of its reach.)
- not covered: No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it. (A rule on the checks, not on the work; no check of this sprint runs it.)
