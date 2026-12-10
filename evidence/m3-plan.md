# Evidence: m3-plan

**pass** · 11 of 11 checks pass · head 3992394 · plan 21b30ce · lock 867363ab2bf2
2026-12-10T04:54:09.703Z · onus 0.22.0 · node v26.7.0 · runtime unknown · model unknown

Work state (git tree): `f464bb24074d5855a6cacd0d132b729a29d7be61`

Levels, stated by the author (no script sees if a check drives the real thing): 0 surface, 0 test, 11 structure.
Each check is a structure check: no check drives the real surface or runs a behaviour test.

Size: 168 lines added, 0 removed, 1 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Sprint M3 of docs/plans/assurance-layer.md: the page for the reader (issue #357). Base branch: sprint/M3. (Context, not a behaviour; the base of the PR is not in the repository.)
- not covered: Write revision 13 of `docs/plans/assurance-layer.md`, as the first PR of sprint M3. (No check can see the order of the PRs; check 1 sees the part.)
- not verified: Revision 13 holds four items, as the issues of the next requests of the sprint say (#358 to #360, items 1 to 4). (Checks 1 to 7 find the request's terms in one item or subheading of the part; they cannot judge that a sentence means what the issue means, or that the plan holds no contradiction with its earlier text.)
- not verified: It takes the place of "Sprint R" (owner, chat, 2026-12-06 and 2026-12-07). (Check 1 finds "Sprint R" with a word of replacing; no "Sprint R" part is in the plan now, so no check can see what it replaces.)
- not verified: It says where the writer records each choice and its reason, in a file in the repository that a script can read (not only the PR body), and the form of one line there, so that `onus brief` makes "Decided for you" from it. (Check 9 finds a file path and a code example of the line in the same item; it cannot run `onus brief`, which this sprint does not build, nor judge that a script can parse the form.)
- not verified: It says what no check proves: that a line of the page is plain. (Check 8 finds the words together; it cannot judge that they say this.)
- not covered: Base: `sprint/M3`. (Said of each issue; the base of a later PR is not in this one.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of m3-plan runs it.)
- not covered: `npm run check` passes. (It holds before the work, so a check of it cannot fail now; the gate and `--tests` run it.)
- not verified: No new skill, no new dependency. (Check 11 sees it only as part of "only the plan changes" in the working tree against the base; it cannot see the PR itself.)

## Request

> Sprint M3 of docs/plans/assurance-layer.md: the page for the reader (issue #357). Base branch: sprint/M3.
> 
> M3.1: plan revision 13, the page for the reader. Write revision 13 of `docs/plans/assurance-layer.md`, as the first PR of sprint M3. It takes the place of "Sprint R" (owner, chat, 2026-12-06 and 2026-12-07). Say where the writer records a choice so that a script can read it (part "Decided for you").
> 
> Revision 13 holds four items, as the issues of the next requests of the sprint say:
> 
> #358 M3.2: onus brief <sprint>, the page of one request
> Revision 13, item 1. The page is made from facts only; no model writes a line. Parts in this order: the result and the action (four forms: passed, safe to merge; passed, look at N things first; blocked, the owner decides; tamper, do not merge), "What changed", "Look at these", "Decided for you", "Next" and "Try it". Each part has 5 lines at most, then "and N more" with the path of the evidence file. A line of more than 100 characters is cut, with a mark. Show the four forms in a fixture repository. Base: `sprint/M3`.
> 
> 
> #359 M3.3: onus brief --sprint, the page of a sprint branch
> Revision 13, item 2. One result line, one line for each request, the "Look at these" of each request joined, one "Next". It makes no line of its own. Base: `sprint/M3`.
> 
> 
> #360 M3.4: the words of the writer, the lead and the author's brief
> Revision 13, items 3 and 4. The writer puts the page of the request first in the PR body; the lead puts the page of the sprint first in the sprint PR. The author's brief: the line that a check prints when it passes says the behaviour, in one plain sentence. No script can check that a line is plain: say so under "what no check proves". `SKILL.md` stays at 80 lines, `writer.md` at 40. Base: `sprint/M3`.
> 
> 
> Also:
> - Revision 13 is a new part at the end of the plan, after revision 12, headed `## Revision 13 (owner, chat, ...)` like the others. It has items 1 to 4 as above, with the four forms of the result, the six parts of the page in their order, the limit of 5 lines a part with "and N more" and the path of the evidence file, and the cut at 100 characters with a mark.
> - It says where the writer records each choice and its reason, in a file in the repository that a script can read (not only the PR body), and the form of one line there, so that `onus brief` makes "Decided for you" from it.
> - It says what no check proves: that a line of the page is plain.
> - The limits stay as revision 12, part E says. No new skill, no new dependency.
> - Besides `acceptance/m3-plan/` and `evidence/`, only `docs/plans/assurance-layer.md` changes. No check runs the whole test command. `npm run check` passes.

## Project tests: pass

`npm run check`

## Passed

### 1-revision-13.mjs: pass

Before, at the lock (1):
```
not met: the plan has no part headed "## Revision 13"
```
Now (0):
```
The plan ends with a part headed `## Revision 13 (owner, chat, ...)` after revision 12; it takes the place of Sprint R and has items 1 to 4.
```

### 10-limits.mjs: pass

Before, at the lock (1):
```
not met: docs/plans/assurance-layer.md has no part headed "## Revision 13"
```
Now (0):
```
Revision 13 keeps the limits of revision 12, and onus.mjs, SKILL.md, writer.md and each workflow file are within them.
```

### 11-scope.mjs: pass

Before, at the lock (1):
```
not met: files other than the plan, acceptance/m3-plan/ and evidence/ differ from HEAD to the working tree: package-lock.json
```
Now (0):
```
From 832832f0b0f8 to the working tree, only the plan, acceptance/m3-plan/ and evidence/ changed: no skill, script or dependency.
```

### 2-request-page.mjs: pass

Before, at the lock (1):
```
not met: docs/plans/assurance-layer.md has no part headed "## Revision 13"
```
Now (0):
```
Revision 13 gives `onus brief <sprint>` as a page made from facts with no model line, with the four result forms, shown in a fixture repository.
```

### 3-six-parts.mjs: pass

Before, at the lock (1):
```
not met: docs/plans/assurance-layer.md has no part headed "## Revision 13"
```
Now (0):
```
Revision 13 names the six parts of the page in order: the result and the action, What changed, Look at these, Decided for you, Next, Try it.
```

### 4-part-limits.mjs: pass

Before, at the lock (1):
```
not met: docs/plans/assurance-layer.md has no part headed "## Revision 13"
```
Now (0):
```
Revision 13 limits each part to 5 lines, then "and N more" with the evidence path, and cuts a line over 100 characters with a mark.
```

### 5-sprint-page.mjs: pass

Before, at the lock (1):
```
not met: docs/plans/assurance-layer.md has no part headed "## Revision 13"
```
Now (0):
```
Revision 13 gives `onus brief --sprint` as one result line, a line per request, their Look at these joined and one Next, with no line of its own.
```

### 6-pr-body.mjs: pass

Before, at the lock (1):
```
not met: docs/plans/assurance-layer.md has no part headed "## Revision 13"
```
Now (0):
```
Revision 13 says the writer puts the request's page first in the PR body and the lead puts the sprint's page first in the sprint PR.
```

### 7-author-line.mjs: pass

Before, at the lock (1):
```
not met: docs/plans/assurance-layer.md has no part headed "## Revision 13"
```
Now (0):
```
Revision 13 says a passing check prints the behaviour in one plain sentence, and keeps SKILL.md at 80 lines and writer.md at 40.
```

### 8-no-check-proves.mjs: pass

Before, at the lock (1):
```
not met: docs/plans/assurance-layer.md has no part headed "## Revision 13"
```
Now (0):
```
Revision 13 says that no check or script proves a line of the page is plain.
```

### 9-decided-for-you.mjs: pass

Before, at the lock (1):
```
not met: docs/plans/assurance-layer.md has no part headed "## Revision 13"
```
Now (0):
```
Revision 13 says the writer records each choice and its reason in evidence/<sprint>.md, one line in a shown form, and onus brief makes Decided for you from it.
```
