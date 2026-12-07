Build issue #347 of daiyanze/Onus: plan revision 12, part B, items 3 and 4 (`docs/plans/assurance-layer.md`).

3. The same state. When these three conditions hold: `onus verify` finds no tamper; the last line of the sprint in the run log has the state of the work now, the id of the lock now, and the result `pass`; and the evidence file is there — then no test and no check runs. The result is `pass`. The output line says that this state passed before and that nothing ran again. No file is written. The tamper rules run each time. `--fresh` runs all. `onus ci` runs all, always: the code says so, and it does not rest on a clone that has no log.
4. The state in the evidence. The evidence file gets a line of its own with the state of the work (the id of the git tree, as in the run log). The result line and the line after it do not change. The state changes no result.

Show it in a fixture repository: `onus verify` two times on the same state, and the second run starts no check (a check that counts its own runs in a file outside the repository shows 1); with `--fresh` it shows 2; a change of one work file, then `onus verify`: the checks run. `onus ci` on that state: each check runs. Keep the result line of the evidence and the words of each tamper line where a locked check or a test reads them. `scripts/onus.mjs` stays at 360 lines or fewer.

No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.
