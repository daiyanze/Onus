# Evidence: p4-perf

**pass** · 11 of 11 checks pass · head 784b5b5 · plan c1b413e · lock fd6357a4afe2
2026-12-05T10:56:58.785Z · onus 0.13.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not verified: `When`: a number must get better. (Check 2 finds the words "number" and "better"; it cannot judge that a reader takes the right meaning from them.)
- not verified: `Steps`, in this order: say what limits the number, before the measure; record a baseline; change one thing; measure again. (Check 3 sees four numbered steps and the key words of each in its place; it cannot see that a writer who follows them does these things.)
- not verified: `Proof`: the author records `acceptance/<sprint>/baseline.json` at the plan commit. (Check 4 reads the words of the `Proof` part; no check sees a real baseline file.)
- not verified: The file gives its fields, so that the author and the writer agree: `command` (the measure), `machine`, `runs` (the count of runs), `median`, `spread`, `margin` (the target, stated before the work). (Check 5 finds the six names as code and "target" and "before" beside `margin`; it does not see the meaning given to the other five, or that an author and a writer read the fields the same way.)
- not verified: One check runs the same measure at the head and compares its median with the recorded baseline. (Check 4 reads the words of the `Proof` part; it cannot see the check that an author writes from them in a real sprint.)
- not verified: It fails unless the median beats the baseline by the margin and by more than the spread. (Check 4 finds the words in one list item or paragraph; no check runs a measure.)
- not verified: It fails at the plan commit. (Check 4 finds "fails" and "plan commit" in one list item or paragraph; no check runs a perf check at a plan commit.)
- not verified: The line that the check prints has the command, the machine, the count of runs and both numbers, so the evidence holds them. (Check 6 reads the words of the `Proof` part; no check sees a printed line or an evidence file of a perf sprint.)
- not verified: `Proof` says what the check does on a machine that is not the machine of the baseline: a number of one machine does not judge another machine. (Check 7 finds one list item or paragraph with the other machine and a result word; it cannot judge that the stated behaviour keeps the number of one machine from judging another.)
- not verified: `Do not`: the parts of the source that are not taken, each with its reason. (Check 8 sees 2 or more list items, each with more than a bare rule; the source is not in the repository, so no check sees that each item is a part of the source, or that its reason is true.)
- not verified: No text of the source is copied. (Check 9 compares runs of 8 words with hashes of the pstack files; it does not see a copied run of fewer than 8 words, or a copy with one word changed in each run.)
- not verified: New code goes to `scripts/onus-more.mjs`. (Check 11 holds `scripts/onus.mjs` at 360 lines, its size now, so a new line there needs a removed line; it does not see where new code is put.)
- not verified: No new skill, no new dependency. (Check 11 compares the skill folders, the `SKILL.md` files and the `package.json` dependency lists with what was there before the work; it does not look at imports.)

## Request

> Sprint P4, part 1: the approach `perf` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover").
> 
> - `skills/onus/approaches/perf.md` has the five parts of an approach (`When`, `Steps`, `Proof`, `Do not`, `Source`) and 60 lines at most. `onus workflow` accepts it.
> - `When`: a number must get better.
> - `Steps`, in this order: say what limits the number, before the measure; record a baseline; change one thing; measure again.
> - `Proof`: the author records `acceptance/<sprint>/baseline.json` at the plan commit. The file gives its fields, so that the author and the writer agree: `command` (the measure), `machine`, `runs` (the count of runs), `median`, `spread`, `margin` (the target, stated before the work). One check runs the same measure at the head and compares its median with the recorded baseline. It fails unless the median beats the baseline by the margin and by more than the spread. It fails at the plan commit. The line that the check prints has the command, the machine, the count of runs and both numbers, so the evidence holds them.
> - `Proof` says what the check does on a machine that is not the machine of the baseline: a number of one machine does not judge another machine.
> - `Do not`: the parts of the source that are not taken, each with its reason. `Source`: pstack `perf-issue` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. No text of the source is copied.
> - `skills/onus/approaches/INDEX.md` has one line for the approach: its name and its `When`.
> 
> Rules for this work:
> - `npm run check` and `npm test` pass.
> - `scripts/onus.mjs` stays at 360 lines at most. New code goes to `scripts/onus-more.mjs`.
> - No new skill, no new dependency.
> 
> ---
> _Generated by [Claude Code](https://claude.ai/code)_

## Project tests: pass

`npm test`

## Passed

### 1-accepted.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/perf.md is not there
```
Now (0):
```
skills/onus/approaches/perf.md has the five parts (When, Steps, Proof, Do not, Source) and 60 lines (60 at most); `onus workflow` accepts it as an approach (exit 0), and `onus lock --approach perf` takes it in a new project
```

### 10-index.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/perf.md is not there
```
Now (0):
```
skills/onus/approaches/INDEX.md has one line for perf with its When ("a number must get better"), and `onus workflow` accepts `Uses: perf` in a new project
```

### 11-rules.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/perf.md is not there
```
Now (0):
```
with skills/onus/approaches/perf.md in place, npm run check passes and npm test passes (79 tests), scripts/onus.mjs has 360 lines (360 at most), the skills are still onus, petition, spec, and package.json has no new dependency
```

### 2-when.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/perf.md is not there
```
Now (0):
```
the When part of skills/onus/approaches/perf.md says that a number must get better: "a number must get better."
```

### 3-steps.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/perf.md is not there
```
Now (0):
```
the Steps part of skills/onus/approaches/perf.md has 4 numbered steps in the order of the request: 1 say what limits the number, before the measure; 2 record a baseline; 3 change one thing; 4 measure again
```

### 4-proof.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/perf.md is not there
```
Now (0):
```
the Proof part of skills/onus/approaches/perf.md says: the author records acceptance/<sprint>/baseline.json at the plan commit; one check runs the same measure at the head and fails unless its median beats the baseline by the margin and by more than the spread; it fails at the plan commit
```

### 5-fields.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/perf.md is not there
```
Now (0):
```
the Proof part of skills/onus/approaches/perf.md gives the six fields of baseline.json as code (command, machine, runs, median, spread, margin) and says that margin is the target, stated before the work; its JSON example parses and has the six keys
```

### 6-line.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/perf.md is not there
```
Now (0):
```
the Proof part of skills/onus/approaches/perf.md says that the line the check prints has the command, the machine, the count of runs and both numbers
```

### 7-other-machine.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/perf.md is not there
```
Now (0):
```
the Proof part of skills/onus/approaches/perf.md says what the check does on a machine that is not the machine of the baseline
```

### 8-do-not.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/perf.md is not there
```
Now (0):
```
the Do not part of skills/onus/approaches/perf.md has 4 list items, each with the thing not taken and a reason
```

### 9-source-no-copy.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/perf.md is not there
```
Now (0):
```
the Source part of skills/onus/approaches/perf.md names pstack perf-issue (cursor/plugins at a0ddd1a) for the order of the steps, and the 389 words of the file hold no run of 8 words from pstack
```
