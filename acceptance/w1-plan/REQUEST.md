Write revision 9 of `docs/plans/assurance-layer.md`. Change no skill and no script.

The design (already agreed; write it as "Revision 9 (owner, chat,
2026-12-06)" in `docs/plans/assurance-layer.md`, in a section "The lead
and the writer"):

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
7. Tokens: in `bench/lib/token-audit.mjs` a subagent whose first prompt
   names `writer.md` has the role `writer`; test this rule before the
   others. Only when a transcript has such a subagent is the main
   session `lead`; else it stays `writer`, so old transcripts give the
   same numbers. `onus tokens` prints a `Lead` row when it has tokens.
8. No change: `workflows/sprint.md`, `scripts/onus.mjs` (360 lines),
   `hooks/`. `SKILL.md` stays at 80 lines at most.
