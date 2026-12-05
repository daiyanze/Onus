U3: `writer.md`, the steps of `SKILL.md`, and the same flow in `README.md`, `README.zh-CN.md` and `AGENTS.md`.

The design (plan revision 9, "The lead and the writer"):

1. Lead: branch, workflow, starts the author, `onus lock`, starts the
   writer, runs `onus verify`, merges, replies. Writer: builds, runs
   `onus verify` until it passes, opens the PR, reports 3 lines at most
   (the last line of `onus verify`, the PR link, the count of choices).
2. The lead gives paths: the request, `acceptance/<sprint>/`, the
   workflow file, the approach file, the brief. It reads the index line
   of an approach and does not open the file.
3. The writer's brief is a new file, `skills/onus/writer.md`, 40 lines
   at most. The steps Build, Verify and Deliver move there. The
   author's brief stays in `SKILL.md`: locked checks read it there.
4. One writer at a time.
5. `onus verify` does not pass: continue the same writer where the
   runtime can; give it the result line and the path of the evidence
   file. The writer was interrupted, or a new request: a new writer.
6. No subagent tool: a new session, as the author step says. Neither
   works: the lead follows `writer.md` itself (today's behaviour).
8. No change: `workflows/sprint.md`, `scripts/onus.mjs` (360 lines),
   `hooks/`. `SKILL.md` stays at 80 lines at most.

Each locked check of each earlier sprint must still pass. Choose wording that keeps them. No new skill. `npm run check`, `npm test` and `npm run test:bench` pass.
