Build issue #351 of daiyanze/Onus: plan revision 12, part B, item 9 (`docs/plans/assurance-layer.md`). A measure, no new command and no new rule.

9. A replay, one time. For each sprint in the history: make a copy of the commit that first holds its evidence; put the work of the sprint back to its plan commit (as `onus probe` takes it); run the test command of its lock one time. Use a script that is not committed. Write the result to `notes/M1-replay.md`: the count of sprints, the count whose removed work the test command of the time sees (red), the count that it does not see (green), the count that could not run (with the reason), and the minutes. Change no rule from these numbers.

No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.
