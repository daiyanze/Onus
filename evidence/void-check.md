# Evidence: void-check

**pass** · 10 of 10 checks pass · head 82f8d22+changes · plan 5b10176 · lock e4ff1cc04bd7
2026-12-10T22:40:39.584Z · onus 0.23.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `a33d56313e7e9ae2d6e1d21e172c09d19ffc994e`

Levels, stated by the author (no script sees if a check drives the real thing): 8 surface, 0 test, 2 structure.

Size: 341 lines added, 30 removed, 8 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: `npm test` and `npm run test:bench` pass. (No check runs a whole test command; `onus verify --tests` runs `npm test`.)
- not covered: Documents are in English, ASD-STE100 style, short.
- not verified: Keep each tamper guarantee that holds now. (Check 5 sees the new tamper cases; the old guarantees are seen only by the earlier sprints' checks and the tests.)
- not verified: Each new rule in a script has a test. (Check 10 sees a changed test file in scripts/ that names --void; it cannot see that each rule has a test.)
- not verified: It must fail at the plan commit: run it in a clean copy of the plan commit that holds the sprint folder as the work tree has it. (Check 4 sees that a replacement that passes at the plan commit is refused and one that fails there is taken; it cannot see how the copy is made.)
- not verified: The writer must not void a check to get past the gate. (Check 9 reads the words of the writer's brief and the skill; no script sees what a writer or a lead does.)
- not verified: The writer never runs `--void`. (Check 9 reads the writer's brief; `onus lock --void` cannot tell who runs it.)
- not verified: The skill says what the lead does then: a new author subagent, with no writer context, reads the request, the check and the writer's words, and decides. (Check 9 reads SKILL.md for one paragraph with the author, no writer context, --void and the lead; it cannot see that the decision is made that way.)

## Request

> The owner's request (Grant, project chat, 2026-12-10), after the proof-v1 pilot on 0.23.0. Base branch: main.
> 
> Give a locked check a way to be voided. In the pilot, all 4 failures of the onus arm had one cause: the author wrote a wrong assertion into a locked check (A08: a POST keeps the client id, which json-server does not do; T3: pages === 26, the old off-by-one). Nothing could correct it: an edit is tamper, and `onus lock --add` refuses a corrected check because it passes at the head. So the writer wrote BLOCKED.md (a false block) or kept the bug to satisfy the check (a false done).
> 
> Wanted:
> 1. `onus lock <sprint> --void <file> --reason "<text>"` voids one locked check. Optional `--replace <new file>` adds the corrected check in the same step.
> 2. A void needs a reason: one line, not empty. No reason: refused, and the lock does not change.
> 3. Only a locked check that fails now can be voided. A check that passes now needs no void: refused. A check that is voided already: refused.
> 4. The replacement is a new check file of the sprint. It must fail at the plan commit: run it in a clean copy of the plan commit that holds the sprint folder as the work tree has it. It need not fail at the head. When the voided check states a level, the replacement must state the same level or a stronger one (surface, then test, then structure). Else: refused, and the lock does not change.
> 5. The void is recorded in the lock, with the file, the reason and the replacement. The lock chain keeps it: a later version of the lock that removes or changes a void is tamper. The voided check file stays, with its hash; a change to it is still tamper.
> 6. `onus verify` does not run a voided check and does not count it. It runs the replacement. The evidence has a part "Voided checks": one line for each void, with the file, the replacement (or "no check replaces it") and the reason.
> 7. The reader page, `onus brief <sprint>`, shows each void under "Look at these". A sprint with a void is never "passed, safe to merge".
> 8. `onus ci` does not run a voided check, also not in the copy of the plan commit, and proves again that each replacement fails at the plan commit. A replacement that passes there is tamper.
> 9. The writer must not void a check to get past the gate. The writer's brief says: a check that you think is wrong stays; do not change the work to satisfy a wrong check; write BLOCKED.md that names the check and why it is wrong. The skill says what the lead does then: a new author subagent, with no writer context, reads the request, the check and the writer's words, and decides. The check stays, or the author writes the replacement and its reason, and the lead runs `onus lock --void`. The writer never runs `--void`.
> 
> Also:
> - Keep each tamper guarantee that holds now. Each new rule in a script has a test. `npm run check`, `npm test` and `npm run test:bench` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency. Do not change protected paths (AGENTS.md).
> - Document the new flag in docs/reference.md, and add a short revision to docs/plans/assurance-layer.md. Documents are in English, ASD-STE100 style, short.

## Project tests: pass

`npm test`

## Passed

### 1-void-replace.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1 --void 1-pages.mjs --reason "the work rightly counts 25 pages; 26 was the old off-by-one" --replace 4-pages.mjs gave exit 1: onus: acceptance/s1 is locked. Add a check with --add; a lock is not made again.
```
Now (0):
```
onus lock --void voids a failing locked check with its reason, with --replace or without, and the lock records the file, the reason and the replacement.
```

### 10-limits.mjs: pass

Before, at the lock (1):
```
not met: no test file of scripts/ is changed to test --void
```
Now (0):
```
Tests of --void in scripts/onus-void.test.mjs; scripts/onus.mjs has 352 lines; no new skill, dependency or protected change; the docs name the void; npm run check passes.
```

### 2-reason-needed.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1 --void 1-pages.mjs --reason "the count is 25, not 26" gave exit 1: onus: acceptance/s1 is locked. Add a check with --add; a lock is not made again.
```
Now (0):
```
A void with no reason, an empty reason or a reason of more than one line is refused and the lock stays the same; a one-line reason is taken.
```

### 3-only-failing.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1 --void 1-pages.mjs --reason "26 was the old off-by-one" gave exit 1: onus: acceptance/s1 is locked. Add a check with --add; a lock is not made again.
```
Now (0):
```
Only a locked check that fails now can be voided: a passing check, an unlocked file and a voided check are refused, and the lock stays the same.
```

### 4-replacement-rules.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1 --void 3-colour.mjs --reason "the request names no colour" --replace 6-colour.mjs gave exit 1: onus: acceptance/s1 is locked. Add a check with --add; a lock is not made again.
```
Now (0):
```
A replacement that passes at the plan commit, of a weaker level, or not new is refused with no change to the lock; a stronger one that fails at the plan commit and passes at the head is taken.
```

### 5-chain-tamper.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1 --void 1-pages.mjs --reason "26 was the old off-by-one" --replace 4-pages.mjs gave exit 1: onus: acceptance/s1 is locked. Add a check with --add; a lock is not made again.
```
Now (0):
```
A lock version that removes or changes a void, and a change to or deletion of a voided check file, is tamper.
```

### 6-verify-evidence.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1 --void 1-pages.mjs --reason "26 was the old off-by-one" --replace 4-pages.mjs gave exit 1: onus: acceptance/s1 is locked. Add a check with --add; a lock is not made again.
```
Now (0):
```
onus verify skips and does not count a voided check, runs its replacement, and the evidence lists each void with its replacement and reason.
```

### 7-brief.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1 --void 1-pages.mjs --reason "26 was the old off-by-one" --replace 4-pages.mjs gave exit 1: onus: acceptance/s1 is locked. Add a check with --add; a lock is not made again.
```
Now (0):
```
onus brief shows each void under "Look at these", and a sprint with a void is not "passed, safe to merge".
```

### 8-ci.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1 --void 1-pages.mjs --reason "26 was the old off-by-one" --replace 4-pages.mjs gave exit 1: onus: acceptance/s1 is locked. Add a check with --add; a lock is not made again.
```
Now (0):
```
onus ci runs no voided check, not in the copy of the plan commit either, and a replacement that passes at the plan commit is tamper.
```

### 9-briefs.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/writer.md has no paragraph that says a check the writer thinks is wrong stays, with BLOCKED.md
```
Now (0):
```
The writer's brief keeps a wrong check and sends it to BLOCKED.md without --void; the skill gives the decision to a new author subagent and the void to the lead.
```
