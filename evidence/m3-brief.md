# Evidence: m3-brief

**pass** · 11 of 11 checks pass · head 490c728 · plan b6630c5 · lock c2f53d861a32
2026-12-10T06:01:18.022Z · onus 0.22.0 · node v26.7.0 · runtime unknown · model unknown

Work state (git tree): `08d5cbba277f1fc360a2e6272ca62c37a70afebd`

Levels, stated by the author (no script sees if a check drives the real thing): 9 surface, 1 test, 1 structure.

Size: 473 lines added, 17 removed, 7 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Sprint M3 of docs/plans/assurance-layer.md, revision 13, item 1 (issue #358). Base branch: sprint/M3. (Context, not a behaviour.)
- not verified: The page is made from facts only; no model writes a line. (The checks see that the page holds the facts of the fixture, not that the command starts no model. No script can check that a line of the page is plain, or that a pass line of a check says the behaviour.)
- not verified: Build it as revision 13 says, in its parts "Item 1: `onus brief <sprint>`, the page of one request" and "Where the writer records a choice". (Checks 1 to 8 hold the forms, parts, limits, cut and decided.md lines; the `Launch` line of `.onus/surface.md` in "Try it" is not checked: the plan fixes no form for that line.)
- not verified: A fail, no evidence file, or evidence of another work state: one line, no page, exit 1. (Check 7: the plan fixes no words for the line with no evidence file; the check takes a line that names evidence/s1.md or `onus verify s1`.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of this sprint runs it.)
- not verified: Each new rule in a script has a test. (Check 10 sees at least 4 new passing tests that hold the four forms, "and N more" and the mark, not that each test reaches its rule.)
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (`--tests` of the lock runs the test command; no check runs these.)
- not verified: `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency. (Check 9 holds these as limits; they are true now, so only its other parts make it fail before the work.)

Findings: 1 kept as checks, 0 dropped (the check passed)

## Request

> Sprint M3 of docs/plans/assurance-layer.md, revision 13, item 1 (issue #358). Base branch: sprint/M3.
> 
> M3.2: onus brief <sprint>, the page of one request. Revision 13, item 1. The page is made from facts only; no model writes a line. Parts in this order: the result and the action (four forms: passed, safe to merge; passed, look at N things first; blocked, the owner decides; tamper, do not merge), "What changed", "Look at these", "Decided for you", "Next" and "Try it". Each part has 5 lines at most, then "and N more" with the path of the evidence file. A line of more than 100 characters is cut, with a mark. Show the four forms in a fixture repository.
> 
> Also:
> - Build it as revision 13 says, in its parts "Item 1: `onus brief <sprint>`, the page of one request" and "Where the writer records a choice" (`evidence/<sprint>/decided.md`, one line `- <path>:<line> | <the choice> | <the reason>`). Read them in docs/plans/assurance-layer.md.
> - A fail, no evidence file, or evidence of another work state: one line, no page, exit 1.
> - No check runs the whole test command. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-four-forms.mjs: pass

Before, at the lock (1):
```
not met: onus brief s1 shows no page (exit 1): onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref> | onus examine <sprint> --base <ref>
```
Now (0):
```
In fixture repositories, onus brief shows the four forms, each with its Next sentence, and writes no file.
```

### 10-tests.mjs: pass

Before, at the lock (1):
```
not met: no test file under scripts/ is new or changed since HEAD
```
Now (0):
```
7 new tests in scripts/onus-brief.test.mjs show the four forms, the limits and the cut, and pass when run alone.
```

### 2-six-parts.mjs: pass

Before, at the lock (1):
```
not met: onus brief s1 shows no page (exit 1): onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref> | onus examine <sprint> --base <ref>
```
Now (0):
```
The page shows the result line, then What changed, Look at these, Decided for you, Next and Try it; What changed lists each work file, the largest change first.
```

### 3-five-lines.mjs: pass

Before, at the lock (1):
```
not met: onus brief s1 shows no page (exit 1): onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref> | onus examine <sprint> --base <ref>
```
Now (0):
```
A part with more than 5 lines shows 5, then "and N more" with the path that holds them all; the result counts all 7 lines.
```

### 4-long-line.mjs: pass

Before, at the lock (1):
```
not met: onus brief s1 shows no page (exit 1): onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref> | onus examine <sprint> --base <ref>
```
Now (0):
```
A line of more than 100 characters is cut to 99 with … as the 100th, after it is put in its form; a short line is whole.
```

### 5-decided.mjs: pass

Before, at the lock (1):
```
not met: onus brief s1 shows no page (exit 1): onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref> | onus examine <sprint> --base <ref>
```
Now (0):
```
Decided for you shows each choice of decided.md as path:line: choice (reason), or choice (reason) for "-"; a bad line is named in Look at these.
```

### 6-try-it.mjs: pass

Before, at the lock (1):
```
not met: onus brief s1 shows no page (exit 1): onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref> | onus examine <sprint> --base <ref>
```
Now (0):
```
Try it gives one node command for each check: the surface checks first, then test, then structure.
```

### 7-no-page.mjs: pass

Before, at the lock (1):
```
not met: for a fail, the line does not name the check that did not pass (2-world.mjs): onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref> | onus examine <sprint> --base <ref>
```
Now (0):
```
For a fail, no evidence file, or evidence of another work state, onus brief prints one line, no page, and exits 1.
```

### 8-no-progress.mjs: pass

Before, at the lock (1):
```
not met: onus brief s1 shows no page (exit 1): onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref> | onus examine <sprint> --base <ref>
```
Now (0):
```
A blocked request with no progress shows the blocked form, and Next names the checks that still fail.
```

### 9-code-limits.mjs: pass

Before, at the lock (1):
```
not met: scripts/onus-more.mjs is not changed since HEAD: the code of onus brief is not there
```
Now (0):
```
The code of onus brief is in scripts/onus-more.mjs; scripts/onus.mjs has 351 lines (+0); no new skill, no new dependency.
```

### 11-brief-path.mjs: pass

Before, at the lock (1):
```
not met: "What changed" has no line "- 文件.txt +1 -0"; it shows: "- app.txt +1 -1", "- \"\\346\\226\\207\\344\\273\\266.txt\" +1 -0"
```
Now (0):
```
The page of a request shows a changed file named 文件.txt as "- 文件.txt +1 -0" in "What changed".
```
