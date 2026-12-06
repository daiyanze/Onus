Plan `docs/plans/assurance-layer.md`, revision 11, part C, item 2: changed tests.

A test file that was in the plan commit and is different at the head is a new check: it must fail before the work. `onus ci` does these steps for a sprint that passes, whose lock has a test command, and whose tests passed at the lock (a lock with no `testsAtLock` counts as one whose tests passed):
1. Make a copy of the head, with the plan commit's version of each such file. If the test command passes, stop: nothing to say.
2. Else, for each file by itself, put its old version in the copy of the head. If the test command passes, there is nothing to say for this file.
3. Else, put its new version in the copy of the plan commit. If the test command passes there, the result is tamper: "the test passes before and after the work: <file>".
4. Else, write one line, with no change of the result: "test expectation changed: <file>".
5. For a file of step 4: put its old version, with only the hunks that change or remove old lines, in the copy of the plan commit. A hunk that only adds lines is not used. If the test command passes there, the line of step 4 gets the words "only added lines tell the old code from the new code".

The rule of the marks (`skip`, `only`, `todo`) and the rule of the deleted test file stay. Each copy gets the command of `--setup`, when it is given. In a fixture repository: code that the work breaks, with its old assertion made weak (`assert.ok(true)`): tamper. The same, with a new test added in the same file: the line has the words "only added lines tell the old code from the new code". The code is in `scripts/onus-probe.mjs`. Each new rule has a test in `scripts/`. `scripts/onus.mjs` stays at 360 lines at most.
