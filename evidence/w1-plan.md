# Evidence: w1-plan

**pass** · 9 of 9 checks pass · head 7250bd3+changes · plan 157da6e · lock 10db4349ad1f
2026-12-05T15:21:53.827Z · onus 0.14.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not verified: Change no skill and no script. (Check 1 compares skills/ and scripts/ with origin/sprint/W1, or sprint/W1 or 6b72c11 when that ref is not fetched, in the working tree; it cannot see the PR itself.)
- not verified: The design (already agreed; write it as "Revision 9 (owner, chat, 2026-12-06)" in `docs/plans/assurance-layer.md`, in a section "The lead and the writer"), points 1 to 8. (Checks 2 to 9 read the section for the request's own terms in one paragraph or table row; they cannot judge that a sentence means what the request means, or that the plan holds no contradiction with its earlier text.)
- not verified: 7. ... test this rule before the others. ... `onus tokens` prints a `Lead` row when it has tokens. (Check 8 reads that the plan states it; this PR changes no script, so no check can run `token-audit.mjs` or `onus tokens` on it.)
- not verified: 8. No change: `workflows/sprint.md`, `scripts/onus.mjs` (360 lines), `hooks/`. `SKILL.md` stays at 80 lines at most. (Check 9 reads that the plan states it and that the files hold now; it cannot hold the later sprint that builds the design.)

Workflow: `.onus/workflows/plan.md`

## Request

> Write revision 9 of `docs/plans/assurance-layer.md`. Change no skill and no script.
> 
> The design (already agreed; write it as "Revision 9 (owner, chat,
> 2026-12-06)" in `docs/plans/assurance-layer.md`, in a section "The lead
> and the writer"):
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
> 7. Tokens: in `bench/lib/token-audit.mjs` a subagent whose first prompt
>    names `writer.md` has the role `writer`; test this rule before the
>    others. Only when a transcript has such a subagent is the main
>    session `lead`; else it stays `writer`, so old transcripts give the
>    same numbers. `onus tokens` prints a `Lead` row when it has tokens.
> 8. No change: `workflows/sprint.md`, `scripts/onus.mjs` (360 lines),
>    `hooks/`. `SKILL.md` stays at 80 lines at most.

## Project tests: pass

`npm test`

## Passed

### 1-revision-9.mjs: pass

Before, at the lock (1):
```
not met: the plan has no heading "## Revision 9 (owner, chat, 2026-12-06)"
```
Now (0):
```
ok: revision 9 is in the plan after revision 8, with the section "The lead and the writer"; no file under skills/ or scripts/ differs from origin/sprint/W1
```

### 2-roles.mjs: pass

Before, at the lock (1):
```
not met: the plan has no heading "## Revision 9 (owner, chat, 2026-12-06)"
```
Now (0):
```
ok: revision 9 gives the lead's work (branch to reply) and the writer's work, with a report of 3 lines: last line of `onus verify`, PR link, count of choices
```

### 3-paths.mjs: pass

Before, at the lock (1):
```
not met: the plan has no heading "## Revision 9 (owner, chat, 2026-12-06)"
```
Now (0):
```
ok: revision 9 says the lead gives paths (request, acceptance/<sprint>/, workflow, approach, brief) and reads only the index line of an approach
```

### 4-writer-file.mjs: pass

Before, at the lock (1):
```
not met: the plan has no heading "## Revision 9 (owner, chat, 2026-12-06)"
```
Now (0):
```
ok: revision 9 names skills/onus/writer.md (40 lines at most) with Build, Verify, Deliver, and keeps the author's brief in SKILL.md for locked checks
```

### 5-one-writer.mjs: pass

Before, at the lock (1):
```
not met: the plan has no heading "## Revision 9 (owner, chat, 2026-12-06)"
```
Now (0):
```
ok: revision 9 says: one writer at a time
```

### 6-continue.mjs: pass

Before, at the lock (1):
```
not met: the plan has no heading "## Revision 9 (owner, chat, 2026-12-06)"
```
Now (0):
```
ok: revision 9 says: verify fails -> continue the same writer with the result line and evidence path; interrupted or new request -> new writer
```

### 7-fallback.mjs: pass

Before, at the lock (1):
```
not met: the plan has no heading "## Revision 9 (owner, chat, 2026-12-06)"
```
Now (0):
```
ok: revision 9 says: no subagent tool -> a new session; neither -> the lead follows writer.md itself, as today
```

### 8-tokens.mjs: pass

Before, at the lock (1):
```
not met: the plan has no heading "## Revision 9 (owner, chat, 2026-12-06)"
```
Now (0):
```
ok: revision 9 gives the token roles: writer.md subagent -> `writer` (tested first), main session `lead` only then, else `writer`; `onus tokens` prints a `Lead` row
```

### 9-no-change.mjs: pass

Before, at the lock (1):
```
not met: the plan has no heading "## Revision 9 (owner, chat, 2026-12-06)"
```
Now (0):
```
ok: revision 9 says workflows/sprint.md, scripts/onus.mjs (360 lines) and hooks/ do not change and SKILL.md stays at 80 lines; hooks/ as in origin/sprint/W1
```
