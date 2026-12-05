# Evidence: p3-root-cause

**pass** · 8 of 8 checks pass · head 0e48283 · plan 7bbed4e · lock 66afd197e4b4
2026-12-05T09:43:43.412Z · onus 0.12.0 · node v22.23.5 · runtime claude-code · model claude-fable-5-2

## No check proves these

- not covered: No text of the source is copied. (The source is `cursor/plugins` at `a0ddd1a`; a check has no network, so it cannot compare the file with it.)
- not verified: Sprint P3, part 1: the approach `root-cause` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover"). (The checks follow the words of the request. Where the plan's table differs, for example "the note" for `findings/<sprint>.md`, no check compares the file with the plan.)
- not verified: `Steps`, in this order: reproduce the defect on the real surface; list the possible causes; cut the set in half each pass with runtime evidence (a log line, a value read while the code runs) until one cause is left; a failing check on the first place that went wrong, added with `onus lock --add` before the fix; the smallest fix at that place; the same surface again. (Check 3 finds the things each step names, each in a numbered step of its own and in order. It cannot see an agent do the steps.)
- not verified: A check on the first place that went wrong, so that a guard around the symptom does not pass. (Check 4 reads these words in `Proof`. No check runs a fix that is only a guard against such a check.)
- not verified: `findings/<sprint>.md` names the cause, the command and the output line that showed it, and each cause that was dropped with the evidence that dropped it; a check reads that file. (Check 4 reads these words in `Proof`. The findings file and its check are the work of a later sprint that uses the approach.)
- not verified: `Do not`: the parts of the source that are not taken, each with its reason. (Check 5 sees 2 list items at least, each with text after its first clause. It cannot see that an item is a part of the source, or that the reason is true.)
- not verified: `Source`: pstack `bug-fix` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. (Check 5 reads the names and the statement in `Source`. It cannot compare the steps with the source.)
- not verified: No new skill, no new dependency. (Check 8 compares the skill folders, the count of `SKILL.md` files and the `package.json` dependency lists with a copy taken before the work. It does not look at imports.)

## Request

> Sprint P3, part 1: the approach `root-cause` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover").
> 
> - `skills/onus/approaches/root-cause.md` has the five parts of an approach (`When`, `Steps`, `Proof`, `Do not`, `Source`) and 60 lines at most. `onus workflow` accepts it.
> - `When`: a defect whose cause is not known.
> - `Steps`, in this order: reproduce the defect on the real surface; list the possible causes; cut the set in half each pass with runtime evidence (a log line, a value read while the code runs) until one cause is left; a failing check on the first place that went wrong, added with `onus lock --add` before the fix; the smallest fix at that place; the same surface again.
> - `Proof`: a check on the reported surface fails at the plan commit with the reported symptom, not with a setup error (`onus lock --symptom`), and passes at the head. `findings/<sprint>.md` names the cause, the command and the output line that showed it, and each cause that was dropped with the evidence that dropped it; a check reads that file. A check on the first place that went wrong, so that a guard around the symptom does not pass.
> - `Do not`: the parts of the source that are not taken, each with its reason. `Source`: pstack `bug-fix` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. No text of the source is copied.
> - `skills/onus/approaches/INDEX.md` has one line for the approach: its name and its `When`.
> - `skills/onus/workflows/bugfix.md` names this approach, and stays at 40 lines at most.
> 
> Rules for this work:
> - `npm run check` and `npm test` pass.
> - `scripts/onus.mjs` stays at 360 lines at most.
> - No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-file-accepted.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/root-cause.md is not there
```
Now (0):
```
skills/onus/approaches/root-cause.md has the five parts (When, Steps, Proof, Do not, Source) in order and 53 lines (60 at most); `onus workflow` accepts it as an approach (exit 0); a project locks with --approach root-cause, and LOCK.json and the evidence name it
```

### 2-when.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/root-cause.md is not there
```
Now (0):
```
the When part of skills/onus/approaches/root-cause.md says: "A defect whose cause is not known." (a defect, and its cause is not known)
```

### 3-steps-order.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/root-cause.md is not there
```
Now (0):
```
the Steps part of skills/onus/approaches/root-cause.md has 6 numbered steps; the six steps of the request are steps 1, 2, 3, 4, 5, 6, in order: reproduce on the real surface; list the causes; halve with runtime evidence; the failing check with `onus lock --add` before the fix; the smallest fix; the same surface again
```

### 4-proof.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/root-cause.md is not there
```
Now (0):
```
the Proof part of skills/onus/approaches/root-cause.md (4 sentences) names: a check on the reported surface that fails at the plan commit with the symptom, not a setup error (`onus lock --symptom`), and passes at the head; findings/<sprint>.md with the cause, the command, the output line and each dropped cause with its evidence, read by a check; a check on the first place that went wrong, against a guard around the symptom
```

### 5-do-not-source.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/root-cause.md is not there
```
Now (0):
```
the Do not part of skills/onus/approaches/root-cause.md has 5 items, each with a reason; the Source part names pstack bug-fix (cursor/plugins at a0ddd1a) and says that only the order of the steps is taken
```

### 6-index-line.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/root-cause.md is not there
```
Now (0):
```
skills/onus/approaches/INDEX.md has one line for each of the 2 approaches (root-cause, text-to-checks); the line for root-cause holds its name and its When ("- `root-cause`: a defect whose cause is not known."), and `onus workflow` accepts `Uses: root-cause` from it
```

### 7-bugfix-names.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/workflows/bugfix.md does not name the approach root-cause
```
Now (0):
```
skills/onus/workflows/bugfix.md names the approach root-cause ("1. find the symptom: what a user sees when the bug shows. give it to the author. a cause that is not known: the approach root-cause."), has 40 lines (40 at most), and `onus workflow` accepts it (exit 0)
```

### 8-rules.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/root-cause.md is not there
```
Now (0):
```
with skills/onus/approaches/root-cause.md in the tree: npm run check passes, npm test passes (62 tests), scripts/onus.mjs has 360 lines (360 at most), the skills are still onus, petition, spec, and package.json has no new dependency
```
