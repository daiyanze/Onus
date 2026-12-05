# Evidence: p4-prototype

**pass** · 9 of 9 checks pass · head e61a556 · plan c23a6fa · lock 46895d6429d7
2026-12-05T10:58:36.729Z · onus 0.13.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not verified: `When`: one open design choice that a small run can settle. (Check 2 finds the words for one choice, "open", "design", a small run and "settle"; it cannot judge that a reader takes the right meaning from them.)
- not verified: `Steps`, in this order: name the open choice and one criterion; make 2 or 3 small versions of it, each in `prototype/<sprint>/<version>/` and each in its own commit; compare them on the criterion; keep one and delete the others. (Check 3 sees the key words of each of the four in a numbered step of its own, in this order; it lets other steps stand between them, and it cannot see that a writer who follows them does these things.)
- not verified: `Proof`: `findings/<sprint>.md` names the criterion, the result of each version, and the version that is kept. (Check 4 reads the words of the `Proof` part; no check sees a real finding.)
- not verified: The file gives the form, so that the author and the writer agree: a line `criterion:`, then for each version `- version:` with `result:` on the line below it, then a line `kept:`. (Check 5 finds these lines in this order in the file; it cannot see that an author and a writer read the form the same way.)
- not verified: One check reads the finding and the history: there are 2 or 3 versions; each has a commit after the plan commit that adds its folder; at the head the folder of the kept version is there and the folders of the others are deleted. (Check 4 reads the words of the `Proof` part; it cannot see the check that an author writes from them in a real sprint.)
- not verified: It fails at the plan commit, because the finding is not there. (Check 4 finds one list item or paragraph with "fail", "plan commit" and a finding that is not there; no check runs a real check of the approach at a plan commit.)
- not verified: The PR names the criterion and the result of each version. (Check 4 finds one list item or paragraph with the PR, "criterion" and "result"; a PR is on a hosted service, and no check sees one.)
- not verified: `Do not`: the parts of the source that are not taken, each with its reason. (Check 6 sees 2 or more list items, each with more than a bare rule; the source is not in the repository, so no check sees that each item is a part of the source, or that its reason is true.)
- not verified: `Source`: pstack `prototype` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. (Check 7 finds the names and the words "order" and "steps" in the `Source` part; it does not see the word "only", and it cannot see that nothing else was taken.)
- not verified: No text of the source is copied. (Check 7 compares runs of 8 words with hashes of the pstack files; it does not see a copied run of fewer than 8 words, or a copy with one word changed in each run.)
- not covered: New code goes to `scripts/onus-more.mjs`. (Check 9 holds `scripts/onus.mjs` at 360 lines; no check sees in which file new code is.)
- not verified: No new skill, no new dependency. (Check 9 compares the skill folders, the `SKILL.md` files and the `package.json` dependency lists with what was there before the work; it does not look at imports.)
- not covered: Sprint P4, part 2: the approach `prototype` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover"). (The title; no check compares the work with the plan document.)

## Request

> Sprint P4, part 2: the approach `prototype` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover").
> 
> - `skills/onus/approaches/prototype.md` has the five parts of an approach (`When`, `Steps`, `Proof`, `Do not`, `Source`) and 60 lines at most. `onus workflow` accepts it.
> - `When`: one open design choice that a small run can settle.
> - `Steps`, in this order: name the open choice and one criterion; make 2 or 3 small versions of it, each in `prototype/<sprint>/<version>/` and each in its own commit; compare them on the criterion; keep one and delete the others.
> - `Proof`: `findings/<sprint>.md` names the criterion, the result of each version, and the version that is kept. The file gives the form, so that the author and the writer agree: a line `criterion:`, then for each version `- version:` with `result:` on the line below it, then a line `kept:`. One check reads the finding and the history: there are 2 or 3 versions; each has a commit after the plan commit that adds its folder; at the head the folder of the kept version is there and the folders of the others are deleted. It fails at the plan commit, because the finding is not there. The PR names the criterion and the result of each version.
> - `Do not`: the parts of the source that are not taken, each with its reason. `Source`: pstack `prototype` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. No text of the source is copied.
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
not met: skills/onus/approaches/prototype.md is not there
```
Now (0):
```
skills/onus/approaches/prototype.md has the five parts (When, Steps, Proof, Do not, Source) and 58 lines (60 at most); `onus workflow` accepts it as an approach (exit 0), and `onus lock --approach prototype` takes it in a new project
```

### 2-when.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/prototype.md is not there
```
Now (0):
```
the When part of skills/onus/approaches/prototype.md names one open design choice that a small run can settle: "one open design choice that a small run can settle."
```

### 3-steps.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/prototype.md is not there
```
Now (0):
```
the Steps part of skills/onus/approaches/prototype.md has 4 numbered steps, with the four of the request in order: step 1 name the open choice and one criterion; step 2 make 2 or 3 small versions, each in prototype/<sprint>/<version>/ and each in its own commit; step 3 compare them on the criterion; step 4 keep one and delete the others
```

### 4-proof.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/prototype.md is not there
```
Now (0):
```
the Proof part of skills/onus/approaches/prototype.md names findings/<sprint>.md with the criterion, each result and the kept version; one check on the finding and the history (2 or 3 versions, a commit after the plan commit that adds each folder, at the head only the kept folder); its fail at the plan commit; and the PR line
```

### 5-finding-form.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/prototype.md is not there
```
Now (0):
```
skills/onus/approaches/prototype.md gives the form of a finding at lines 25 to 30: `criterion:`, 2 time(s) `- version:` with `result:` on the line below it, then `kept:`
```

### 6-do-not.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/prototype.md is not there
```
Now (0):
```
the Do not part of skills/onus/approaches/prototype.md has 5 list items, each with the thing not taken and a reason
```

### 7-source-no-copy.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/prototype.md is not there
```
Now (0):
```
the Source part of skills/onus/approaches/prototype.md names pstack prototype (cursor/plugins at a0ddd1a) for the order of the steps, and the 360 words of the file hold no run of 8 words from pstack
```

### 8-index.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/prototype.md is not there
```
Now (0):
```
skills/onus/approaches/INDEX.md has one line for prototype with its When ("one open design choice that a small run can settle"), and `onus workflow` accepts `Uses: prototype` in a new project
```

### 9-rules.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/prototype.md is not there
```
Now (0):
```
with skills/onus/approaches/prototype.md in place, npm run check passes and npm test passes (79 tests), scripts/onus.mjs has 360 lines (360 at most), the skills are still onus, petition, spec, and package.json has no new dependency
```
