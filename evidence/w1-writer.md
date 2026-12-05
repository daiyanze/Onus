# Evidence: w1-writer

**pass** · 9 of 9 checks pass · head 33b6495+changes · plan 06cb523 · lock 7f7a73794f25
2026-12-05T16:45:02.869Z · onus 0.14.0 · node v24.22.3 · runtime unknown · model unknown

## No check proves these

- not verified: 1. Lead: branch, workflow, starts the author, `onus lock`, starts the writer, runs `onus verify`, merges, replies. Writer: builds, runs `onus verify` until it passes, opens the PR, reports 3 lines at most (the last line of `onus verify`, the PR link, the count of choices). (Checks 1 to 3 read the steps of SKILL.md and writer.md for each step and its order; they cannot see a lead or a writer do it in a run.)
- not verified: 2. The lead gives paths: the request, `acceptance/<sprint>/`, the workflow file, the approach file, the brief. It reads the index line of an approach and does not open the file. (Check 4 reads the step that starts the writer and the sentences of the steps; it cannot see what a lead opens or sends.)
- not verified: 4. One writer at a time. (Check 5 reads that the steps say it; it cannot see a runtime start two writers.)
- not verified: 5. `onus verify` does not pass: continue the same writer where the runtime can; give it the result line and the path of the evidence file. The writer was interrupted, or a new request: a new writer. (Check 6 reads the steps; it cannot see a runtime continue a subagent.)
- not verified: 6. No subagent tool: a new session, as the author step says. Neither works: the lead follows `writer.md` itself (today's behaviour). (Check 7 reads the step that starts the writer; no runtime is run without a subagent tool.)
- not verified: U3: `writer.md`, the steps of `SKILL.md`, and the same flow in `README.md`, `README.zh-CN.md` and `AGENTS.md`. (Check 8 sees that each of the three files names writer.md and the lead in one part; it cannot judge that the flow told there is the same as the steps.)
- not covered: Each locked check of each earlier sprint must still pass. Choose wording that keeps them.
- not covered: No new skill.
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (Left to the test command of `onus lock`.)

## Request

> U3: `writer.md`, the steps of `SKILL.md`, and the same flow in `README.md`, `README.zh-CN.md` and `AGENTS.md`.
> 
> The design (plan revision 9, "The lead and the writer"):
> 
> 1. Lead: branch, workflow, starts the author, `onus lock`, starts the
>    writer, runs `onus verify`, merges, replies. Writer: builds, runs
>    `onus verify` until it passes, opens the PR, reports 3 lines at most
>    (the last line of `onus verify`, the PR link, the count of choices).
> 2. The lead gives paths: the request, `acceptance/<sprint>/`, the
>    workflow file, the approach file, the brief. It reads the index line
>    of an approach and does not open the file.
> 3. The writer's brief is a new file, `skills/onus/writer.md`, 40 lines
>    at most. The steps Build, Verify and Deliver move there. The
>    author's brief stays in `SKILL.md`: locked checks read it there.
> 4. One writer at a time.
> 5. `onus verify` does not pass: continue the same writer where the
>    runtime can; give it the result line and the path of the evidence
>    file. The writer was interrupted, or a new request: a new writer.
> 6. No subagent tool: a new session, as the author step says. Neither
>    works: the lead follows `writer.md` itself (today's behaviour).
> 8. No change: `workflows/sprint.md`, `scripts/onus.mjs` (360 lines),
>    `hooks/`. `SKILL.md` stays at 80 lines at most.
> 
> Each locked check of each earlier sprint must still pass. Choose wording that keeps them. No new skill. `npm run check`, `npm test` and `npm run test:bench` pass.

## Project tests: pass

`npm test`

## Passed

### 1-writer-file.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/writer.md is missing
```
Now (0):
```
ok: skills/onus/writer.md has 28 lines (40 at most) and 5 steps: build in commits, onus verify until it passes, evidence/<sprint>.md, open the PR
```

### 2-report.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/writer.md is missing
```
Now (0):
```
ok: skills/onus/writer.md says the writer reports 3 lines at most: the last line of onus verify, the PR link, the count of choices ("5. Report. Report to the lead 3 lines at most, and nothing else: the last line o...")
```

### 3-lead-steps.mjs: pass

Before, at the lock (1):
```
not met: no step of skills/onus/SKILL.md at or after step 4 does this: start the writer with writer.md
```
Now (0):
```
ok: skills/onus/SKILL.md (80 lines, 80 at most, the author's brief still in it) has the lead's steps in order: make the branch (1), pick the workflow (2), start the author (3), run onus lock (4), start the writer with writer.md (5), run onus verify (6), merge (8), reply (8); no step builds or pushes
```

### 4-paths.mjs: pass

Before, at the lock (1):
```
not met: no step of skills/onus/SKILL.md names writer.md: the lead does not start a writer with its brief
```
Now (0):
```
ok: the step of skills/onus/SKILL.md that starts the writer gives paths (request, acceptance/<sprint>/, workflow, approach, writer.md), and the lead reads only the index line: "A line fits: you read only its index line and do not open the approach file; the writer op"
```

### 5-one-writer.mjs: pass

Before, at the lock (1):
```
not met: no step of skills/onus/SKILL.md names writer.md: the lead does not start a writer with its brief
```
Now (0):
```
ok: the steps of skills/onus/SKILL.md say one writer at a time: "One writer at a time."
```

### 6-continue.mjs: pass

Before, at the lock (1):
```
not met: no step of skills/onus/SKILL.md names writer.md: the lead does not start a writer with its brief
```
Now (0):
```
ok: skills/onus/SKILL.md continues the same writer with the result line and the evidence path when onus verify does not pass, and starts a new writer when it was interrupted or for a new request
```

### 7-fallback.mjs: pass

Before, at the lock (1):
```
not met: no step of skills/onus/SKILL.md names writer.md: the lead does not start a writer with its brief
```
Now (0):
```
ok: the step of skills/onus/SKILL.md that starts the writer says: no subagent tool, a new session; neither works, the lead follows writer.md itself
```

### 8-docs.mjs: pass

Before, at the lock (1):
```
not met: README.md does not name writer.md: it does not tell the flow of the lead and the writer
```
Now (0):
```
ok: the lead and the writer with writer.md are named in README.md ("How one request goes"), AGENTS.md ("How to work here"), README.zh-CN.md ("一个需求怎么走")
```

### 9-no-change.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/writer.md is missing
```
Now (0):
```
ok: skills/onus/writer.md is there, and workflows/sprint.md, scripts/onus.mjs (360 lines) and hooks/ are as at 41bbeff
```
