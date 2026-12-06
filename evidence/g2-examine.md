# Evidence: g2-examine

**pass** · 9 of 9 checks pass · head 3897573 · plan 84ef26c · lock 55c4e114566b
2026-12-06T21:35:47.081Z · onus 0.19.0 · node v22.23.5 · runtime unknown · model unknown

Levels, stated by the author (no script sees if a check drives the real thing): 5 surface, 1 test, 3 structure.

Size: 202 lines added, 26 removed, 5 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: Plan `docs/plans/assurance-layer.md`, revision 10, "The examination at sprint end", items 1, 4 and 6, as revision 11, part F, changes them. (A reference to the plan; the items are the sentences below.)
- not verified: The workflow `sprint` (`skills/onus/workflows/sprint.md`) calls `examine` one time, on the diff of the whole sprint branch, before the sprint PR. (Check 2 reads the steps of sprint.md; it cannot see a lead follow them.)
- not verified: A script starts it, so that the evidence of the examine run names how the examiner was started (the command, or "subagent"). (Check 4 sees the command in evidence/ when ONUS_EXAMINER is set, through `onus examine <sprint> --base <ref>`, a command name the request does not give; no check sees "subagent" when it is not set.)
- not verified: Onus names no model. (Check 4 reads examine.md and sprint.md for model names; it cannot see every file of Onus.)
- not verified: The part `Examined` of the sprint note and the count to 10 sprints are not built. (Check 6 sees no `Examined` in sprint.md and scripts/onus-more.mjs; a check of a thing that is not built passes now, so the count to 10 has no check.)
- not verified: The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; `scripts/onus.mjs` stays at 360 lines at most. (Check 8 sees ONUS_EXAMINER there and not in onus.mjs, and the line count; it cannot see that all the new code is there.)
- not verified: Each new rule has a test in `scripts/`. (Check 9 sees at least 2 passing tests named "examine" or "examiner" in files that import onus-more.mjs or onus-probe.mjs; it cannot map each rule to a test.)

## Request

> Plan `docs/plans/assurance-layer.md`, revision 10, "The examination at sprint end", items 1, 4 and 6, as revision 11, part F, changes them.
> 
> 1. The workflow `examine` (`skills/onus/workflows/examine.md`) takes the diff that its caller names: one request, or a whole sprint branch.
> 2. The workflow `sprint` (`skills/onus/workflows/sprint.md`) calls `examine` one time, on the diff of the whole sprint branch, before the sprint PR.
> 3. The examiner reads the report of `onus probe` first, when there is one.
> 4. When `ONUS_EXAMINER` is set, the examiner starts as that shell command and not as a subagent. The prompt is in `$ONUS_PROMPT`. A script starts it, so that the evidence of the examine run names how the examiner was started (the command, or "subagent"). Onus names no model.
> 5. A finding that is kept becomes a new check of the request: the examiner writes it and `onus lock <sprint> --add <file>` adds it. The lock chain of sprint N1 then refuses a change of that added check.
> 6. Each workflow file stays at 40 lines at most (`sprint.md` has 40 now, `examine.md` 39), so the new step takes the place of other lines. The part `Examined` of the sprint note and the count to 10 sprints are not built.
> 7. In a fixture repository, the examine step with `ONUS_EXAMINER` set to a script that writes one failing check: the check is added, and a later change of that check gives tamper.
> 
> The new code is in `scripts/onus-more.mjs` or `scripts/onus-probe.mjs`; `scripts/onus.mjs` stays at 360 lines at most. Each new rule has a test in `scripts/`.

## Project tests: pass

`npm test`

## Passed

### 1-named-diff.mjs: pass

Before, at the lock (1):
```
not met: onus examine (the whole sprint branch, --base main) with ONUS_EXAMINER set gave exit 1, wanted 0: onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref>
```
Now (0):
```
onus examine gives the examiner the diff its caller names: --base main names the files of both requests of the sprint branch; --base the commit before s2 names only the file of s2
```

### 2-sprint-calls.mjs: pass

Before, at the lock (1):
```
not met: 0 steps of sprint.md name the workflow examine; wanted exactly 1 (it is called one time)
```
Now (0):
```
sprint.md calls examine in one step (step 3), on the diff of the whole sprint branch, before the step that opens the sprint's PR (step 6)
```

### 3-probe-first.mjs: pass

Before, at the lock (1):
```
not met: onus examine (--base main, with a report of onus probe) with ONUS_EXAMINER set gave exit 1, wanted 0: onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref>
```
Now (0):
```
onus examine gives the examiner the report of onus probe, and examine.md has the examiner read it first, before the code
```

### 4-examiner-command.mjs: pass

Before, at the lock (1):
```
not met: onus examine (--base main) with ONUS_EXAMINER set gave exit 1, wanted 0: onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref>
```
Now (0):
```
onus examine started the ONUS_EXAMINER command one time with $ONUS_PROMPT, and evidence/s1/examine.md names that command; the workflows name no model
```

### 5-finding-added.mjs: pass

Before, at the lock (1):
```
not met: onus examine (an examiner that writes 2-bye.sh and 3-hello.sh) with ONUS_EXAMINER set gave exit 1, wanted 0: onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref>
```
Now (0):
```
a finding of the examiner that fails now is added to the lock, one that passes is dropped and counted, and a later change of the added check gives tamper (exit 2)
```

### 6-workflow-room.mjs: pass

Before, at the lock (1):
```
not met: examine.md does not name ONUS_EXAMINER and $ONUS_PROMPT
```
Now (0):
```
each workflow file has 40 lines at most, examine.md names ONUS_EXAMINER and $ONUS_PROMPT, sprint.md names examine, onus workflow accepts both, and no part Examined is built
```

### 7-fixture-tamper.mjs: pass

Before, at the lock (1):
```
not met: onus examine (an examiner that writes one failing check) with ONUS_EXAMINER set gave exit 1, wanted 0: onus: usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref>
```
Now (0):
```
the examine step with ONUS_EXAMINER set to a script adds its one failing check to the lock, and a later change of that check gives tamper (exit 2, the evidence names 2-bye.sh)
```

### 8-code-place.mjs: pass

Before, at the lock (1):
```
not met: neither scripts/onus-more.mjs nor scripts/onus-probe.mjs names ONUS_EXAMINER
```
Now (0):
```
the examiner command is in scripts/onus-more.mjs, not in scripts/onus.mjs, which has 350 lines (360 at most)
```

### 9-rule-tests.mjs: pass

Before, at the lock (1):
```
not met: 0 tests in the files that import onus-more.mjs or onus-probe.mjs have names that say "examine" or "examiner"; wanted at least 2
```
Now (0):
```
the 1 test files with the 5 tests of the examiner pass (files that import onus-more.mjs or onus-probe.mjs)
```
