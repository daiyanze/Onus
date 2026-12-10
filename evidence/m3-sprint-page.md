# Evidence: m3-sprint-page

**pass** · 13 of 13 checks pass · head efbd709 · plan 197a00f · lock b970085e219c
2026-12-10T05:35:19.959Z · onus 0.22.0 · node v26.7.0 · runtime unknown · model unknown

Work state (git tree): `faa1ae59f5c7da2de75ec94dca0f09be79e52452`

Levels, stated by the author (no script sees if a check drives the real thing): 10 surface, 1 test, 2 structure.

Size: 189 lines added, 11 removed, 4 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Sprint M3 of docs/plans/assurance-layer.md, revision 13, item 2 (issue #359). Base branch: sprint/M3. (Context, not a behaviour.)
- not verified: It makes no line of its own. (Check 5 sees that each line is a line of a request page, with or without `<sprint>: ` before it, or a heading of a request page, or an `and N more: ` line. No script can check that a line of the page is plain, or that a pass line of a check says the behaviour.)
- not verified: Build it as revision 13 says, in its part "Item 2: `onus brief --sprint`, the page of a sprint branch" (the requests the branch adds against the base, `--base <ref>`, `main` when not given; the worst form first: tamper, blocked, look first, safe to merge; a request with no page is worst of all). (Checks 1, 6 and 7. The plan fixes no order for the lines of the requests, no Next when two requests share the worst form, and no exit code for the sprint page; no check holds these.)
- not verified: It uses the page of one request that `onus brief <sprint>` makes already. (Checks 2 to 5 compare the lines with the pages of `onus brief <sprint>`, not the code that makes them.)
- not verified: The limits of item 1, steps 6 and 7 (5 lines a part, then `and N more: <path>`; a line of more than 100 characters cut, with a mark), hold for each part. (Checks 8 and 9. The plan fixes no path for the `and N more` line of the lines of the requests or of the joined "Look at these"; check 8 takes any path.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 11 sees at least 3 new passing tests that name `--sprint`, two forms and the limits, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency. (Check 10 holds these as limits; they are true now, so only its other part makes it fail before the work.)
- not verified: In `--sprint`, the work-state test of item 1, step 5, is not made for each request: on a sprint branch each request was merged after its own `onus verify`, so its evidence is of an earlier work state, and `onus ci` on the sprint PR runs each check again. A fail or a missing evidence file still gives that request no page. Revision 13, item 2 gets a step that says so (lead, 2026-12-10). (Check 12 shows the page of requests verified at older work states; check 7 holds the fail and the missing evidence file; check 13 sees a new step in item 2 by a loose match on its words. That `onus ci` runs each check again is not checked here.)

## Request

> Sprint M3 of docs/plans/assurance-layer.md, revision 13, item 2 (issue #359). Base branch: sprint/M3.
> 
> M3.3: onus brief --sprint, the page of a sprint branch. Revision 13, item 2. One result line, one line for each request, the "Look at these" of each request joined, one "Next". It makes no line of its own.
> 
> Also:
> - Build it as revision 13 says, in its part "Item 2: `onus brief --sprint`, the page of a sprint branch" (the requests the branch adds against the base, `--base <ref>`, `main` when not given; the worst form first: tamper, blocked, look first, safe to merge; a request with no page is worst of all). Read it in docs/plans/assurance-layer.md. It uses the page of one request that `onus brief <sprint>` makes already.
> - The limits of item 1, steps 6 and 7 (5 lines a part, then `and N more: <path>`; a line of more than 100 characters cut, with a mark), hold for each part.
> - In `--sprint`, the work-state test of item 1, step 5, is not made for each request: on a sprint branch each request was merged after its own `onus verify`, so its evidence is of an earlier work state, and `onus ci` on the sprint PR runs each check again. A fail or a missing evidence file still gives that request no page. Revision 13, item 2 gets a step that says so (lead, 2026-12-10).
> - No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-worst-form.mjs: pass

Before, at the lock (1):
```
not met: onus brief --sprint  prints no page (exit 1): onus: brief: no evidence/--sprint.md. Run onus verify --sprint.
```
Now (0):
```
The sprint page starts with the form of its worst request (tamper, then blocked, then look first, then safe) and the count of requests; look first counts all their lines.
```

### 10-code-limits.mjs: pass

Before, at the lock (1):
```
not met: no script under scripts/ is changed since HEAD and holds "--sprint": the code of onus brief --sprint is not there
```
Now (0):
```
The code of onus brief --sprint is in scripts/onus-more.mjs, scripts/onus.mjs; scripts/onus.mjs has 351 lines; no new skill, no new dependency.
```

### 11-tests.mjs: pass

Before, at the lock (1):
```
not met: no test file under scripts/ is new or changed since HEAD
```
Now (0):
```
4 new tests in scripts/onus-brief.test.mjs show onus brief --sprint, the order of the worst form and the limits, and pass when run alone.
```

### 12-older-state.mjs: pass

Before, at the lock (1):
```
not met: onus brief --sprint  prints no page (exit 1): onus: brief: no evidence/--sprint.md. Run onus verify --sprint.
```
Now (0):
```
On a sprint branch whose requests were verified one by one, the sprint page still shows each request with its form and lines, though onus brief <earlier> alone refuses.
```

### 13-plan-step.mjs: pass

Before, at the lock (1):
```
not met: revision 13, item 2, of docs/plans/assurance-layer.md is not changed since HEAD
```
Now (0):
```
Revision 13, item 2, of the plan has a step that says --sprint does not make the work-state test for each request.
```

### 2-request-lines.mjs: pass

Before, at the lock (1):
```
not met: onus brief --sprint  prints no page (exit 1): onus: brief: no evidence/--sprint.md. Run onus verify --sprint.
```
Now (0):
```
The sprint page has one line "<sprint>: <its form>" for each request, with the form of that request's own page.
```

### 3-look-joined.mjs: pass

Before, at the lock (1):
```
not met: onus brief --sprint  prints no page (exit 1): onus: brief: no evidence/--sprint.md. Run onus verify --sprint.
```
Now (0):
```
The sprint page joins the "Look at these" lines of each request, each with its sprint name before it, and counts their sum.
```

### 4-next.mjs: pass

Before, at the lock (1):
```
not met: onus brief --sprint  prints no page (exit 1): onus: brief: no evidence/--sprint.md. Run onus verify --sprint.
```
Now (0):
```
The sprint page shows one Next, the Next of its worst request word for word, and not the Next of the others.
```

### 5-no-own-line.mjs: pass

Before, at the lock (1):
```
not met: onus brief --sprint  prints no page (exit 1): onus: brief: no evidence/--sprint.md. Run onus verify --sprint.
```
Now (0):
```
Each line of the sprint page after its result line is a line of a request's page, with its sprint name before it, in the order result, requests, Look at these, Next.
```

### 6-base.mjs: pass

Before, at the lock (1):
```
not met: onus brief --sprint  prints no page (exit 1): onus: brief: no evidence/--sprint.md. Run onus verify --sprint.
```
Now (0):
```
The sprint page shows the requests that the branch adds against main, or against the --base ref when given, and no other.
```

### 7-no-page.mjs: pass

Before, at the lock (1):
```
not met: the first line of the sprint page is "onus: brief: no evidence/--sprint.md. Run onus verify --sprint."; wanted the one line of n-none: onus: brief: no evidence/n-none.md. Run onus verify n-none.
```
Now (0):
```
A request with no page is worse than tamper: its one line is the result line of the sprint page.
```

### 8-five-lines.mjs: pass

Before, at the lock (1):
```
not met: onus brief --sprint  prints no page (exit 1): onus: brief: no evidence/--sprint.md. Run onus verify --sprint.
```
Now (0):
```
Each part of the sprint page shows 5 lines at most, then "and N more" with a path; the result line counts all lines and all requests.
```

### 9-long-line.mjs: pass

Before, at the lock (1):
```
not met: onus brief --sprint  prints no page (exit 1): onus: brief: no evidence/--sprint.md. Run onus verify --sprint.
```
Now (0):
```
On the sprint page a line of more than 100 characters, with its sprint name before it, is cut to 99 with … as the 100th.
```
