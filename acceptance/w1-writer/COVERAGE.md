# Coverage of w1-writer

- not verified: 1. Lead: branch, workflow, starts the author, `onus lock`, starts the writer, runs `onus verify`, merges, replies. Writer: builds, runs `onus verify` until it passes, opens the PR, reports 3 lines at most (the last line of `onus verify`, the PR link, the count of choices). (Checks 1 to 3 read the steps of SKILL.md and writer.md for each step and its order; they cannot see a lead or a writer do it in a run.)
- not verified: 2. The lead gives paths: the request, `acceptance/<sprint>/`, the workflow file, the approach file, the brief. It reads the index line of an approach and does not open the file. (Check 4 reads the step that starts the writer and the sentences of the steps; it cannot see what a lead opens or sends.)
- not verified: 4. One writer at a time. (Check 5 reads that the steps say it; it cannot see a runtime start two writers.)
- not verified: 5. `onus verify` does not pass: continue the same writer where the runtime can; give it the result line and the path of the evidence file. The writer was interrupted, or a new request: a new writer. (Check 6 reads the steps; it cannot see a runtime continue a subagent.)
- not verified: 6. No subagent tool: a new session, as the author step says. Neither works: the lead follows `writer.md` itself (today's behaviour). (Check 7 reads the step that starts the writer; no runtime is run without a subagent tool.)
- not verified: U3: `writer.md`, the steps of `SKILL.md`, and the same flow in `README.md`, `README.zh-CN.md` and `AGENTS.md`. (Check 8 sees that each of the three files names writer.md and the lead in one part; it cannot judge that the flow told there is the same as the steps.)
- not covered: Each locked check of each earlier sprint must still pass. Choose wording that keeps them.
- not covered: No new skill.
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (Left to the test command of `onus lock`.)
