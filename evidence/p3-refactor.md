# Evidence: p3-refactor

**pass** · 11 of 11 checks pass · head 3e94cc3 · plan 36625ae · lock 85a5a6a52966
2026-12-05T10:00:48.362Z · onus 0.12.0 · node v22.23.5 · runtime claude-code · model claude-fable-5-2

## No check proves these

- not verified: `When`: the structure changes, the behaviour must not. (Check 2 reads the words of the `When` part; it cannot judge that a reader takes the right meaning from them.)
- not verified: `Steps`, in this order: pin the behaviour with checks; name the target shape; delete before adding (dead code first); move in small steps, each with the checks green. (Check 3 finds four numbered steps with the terms of the request, in order; it cannot see that a writer who follows them works in that order.)
- not verified: `Proof`: behaviour checks that pass at the plan commit and at the head; one structure check, the reason for the refactor, that fails at the plan commit; the project's test count does not fall. (Check 4 reads the words of the `Proof` part; it cannot see the checks that an author writes from it, and it does not look for the words "the reason for the refactor".)
- not verified: The file says that this is the one case where a check does not fail first. (Check 4 finds one sentence with "one" or "only" and a check that does not fail; it cannot judge its meaning.)
- not verified: `Do not`: the parts of the source that are not taken, each with its reason. (Check 5 sees list items, each with a second sentence or a reason word; the source is not in the repository, so no check can see that the items are parts of the source, or that the reasons are good.)
- not verified: `Source`: pstack `refactoring` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. (Check 5 reads the names in the `Source` part; it cannot see that only the order of the steps was taken.)
- not verified: No text of the source is copied. (Check 5 compares each run of 8 words with hashes made from the pstack files at `a0ddd1a` for sprint plan-r8; a copy with a changed word in each 8 is not seen, and the check cannot make the hashes again without the network.)
- not verified: `onus lock <sprint> --approach refactor --keep <file>` locks a check that passes now. (Checks 7 to 10 give `--keep` the name of the check file, as in `--keep 1-behaviour.sh`; no check gives it a path.)
- not verified: `LOCK.json` marks each kept check. (Check 7 looks for a key with "keep" or "kept" that names the check or is in its entry; a mark with another name is not seen.)
- not verified: A kept check that changed after the plan commit is tamper. (Check 9 changes the check file; no check changes the mark of the kept check in `LOCK.json` after the plan commit.)
- not verified: Each new rule in a script has a test. (Check 11 sees a test file with the word `keep` and more passing tests than the 62 before the work; it cannot see that each new rule has its own test.)
- not verified: `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`. (Check 11 counts the lines and sees code on `keep` in `onus-more.mjs`; it cannot see how much of the new code is there.)
- not verified: No new skill, no new dependency. (Check 11 compares the skill folders, the `SKILL.md` files and the `package.json` dependency lists with what was there before the work; it does not look at imports.)

## Request

> Sprint P3, part 2: the approach `refactor`, and `onus lock --keep` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover").
> 
> - `skills/onus/approaches/refactor.md` has the five parts of an approach (`When`, `Steps`, `Proof`, `Do not`, `Source`) and 60 lines at most. `onus workflow` accepts it.
> - `When`: the structure changes, the behaviour must not.
> - `Steps`, in this order: pin the behaviour with checks; name the target shape; delete before adding (dead code first); move in small steps, each with the checks green.
> - `Proof`: behaviour checks that pass at the plan commit and at the head; one structure check, the reason for the refactor, that fails at the plan commit; the project's test count does not fall. The file says that this is the one case where a check does not fail first.
> - `Do not`: the parts of the source that are not taken, each with its reason. `Source`: pstack `refactoring` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. No text of the source is copied.
> - `skills/onus/approaches/INDEX.md` has one line for the approach: its name and its `When`.
> - `onus lock <sprint> --approach refactor --keep <file>` locks a check that passes now. `--keep` can be given more than one time. `LOCK.json` marks each kept check.
> - `onus lock` refuses `--keep` with no approach or with an approach that is not `refactor`; for a file that is not a check of the sprint; when the kept check fails now; and when each check is kept (one check must fail now). A check with no `--keep` must still fail now.
> - `onus verify`: a kept check must pass at the head, like each other check. A kept check that changed after the plan commit is tamper.
> - `onus ci`: a kept check must pass in a clean copy of the plan commit; when it fails there, the result is tamper. Each other check must fail there, as before.
> 
> Rules for this work:
> - Each new rule in a script has a test. `npm run check` and `npm test` pass.
> - `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`.
> - No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-approach-file.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/refactor.md is not there
```
Now (0):
```
skills/onus/approaches/refactor.md has the five parts in order and 55 lines (60 at most); onus workflow accepts it as an approach (exit 0); onus lock --approach refactor finds it from a project with no approach of its own
```

### 10-ci-kept.mjs: pass

Before, at the lock (1):
```
not met: an honest refactor: wanted `onus lock s --approach refactor --keep 1-behaviour.sh` to lock (exit 0, a LOCK.json), got exit 1 and "onus: 1-behaviour.sh passes before the work. A check must fail now."
```
Now (0):
```
onus ci passes an honest refactor with a kept check (exit 0); gives tamper when the kept check fails in a clean copy of the plan commit (exit 2, the check named); and still gives tamper when a check with no --keep passes there (exit 2)
```

### 11-rules.mjs: pass

Before, at the lock (1):
```
not met: no scripts/*.test.mjs has the word `keep`, so the new rules have no test
```
Now (0):
```
scripts/onus-keep.test.mjs tests keep, npm test passes with 79 tests (62 before), npm run check passes, scripts/onus.mjs has 360 lines (360 at most) and onus-more.mjs has code on keep, the skills are still onus, petition, spec, and package.json has no new dependency
```

### 2-when.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/refactor.md is not there
```
Now (0):
```
the When part of skills/onus/approaches/refactor.md says: "The structure changes, the behaviour must not."
```

### 3-steps-order.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/refactor.md is not there
```
Now (0):
```
the Steps of skills/onus/approaches/refactor.md hold, in order: pin the behaviour with checks (step 1), name the target shape (step 2), delete before adding, dead code first (step 4), small steps with the checks green (step 5)
```

### 4-proof.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/refactor.md is not there
```
Now (0):
```
the Proof of skills/onus/approaches/refactor.md names behaviour checks that pass at the plan commit and at the head, a structure check that fails at the plan commit, and a test count that does not fall (3 items); the file says: "## Proof This is the one case where a check does not fail first."
```

### 5-do-not-source.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/refactor.md is not there
```
Now (0):
```
Do not of skills/onus/approaches/refactor.md has 5 items, each with a reason; Source names pstack refactoring, cursor/plugins at a0ddd1a, and the order of the steps; the 395 words of the file hold no run of 8 words from pstack
```

### 6-index-line.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/INDEX.md has 0 lines that start with - `refactor`:; wanted 1
```
Now (0):
```
skills/onus/approaches/INDEX.md has one line for refactor, and it is the When of skills/onus/approaches/refactor.md ("the structure changes, the behaviour must not"); onus workflow accepts `Uses: refactor` from a project (the name is in the index)
```

### 7-lock-keep.mjs: pass

Before, at the lock (1):
```
not met: one check that passes now, kept, and one that fails now: wanted `onus lock s --approach refactor --keep 1-behaviour.sh` to lock (exit 0, a LOCK.json), got exit 1 and "onus: 1-behaviour.sh passes before the work. A check must fail now."
```
Now (0):
```
onus lock --approach refactor --keep locks a check that passes now (exit 0); with two --keep it locks two; LOCK.json marks each kept check and no other check
```

### 8-lock-refuses.mjs: pass

Before, at the lock (1):
```
not met: the twin: the approach refactor and one kept check that passes: wanted `onus lock s --approach refactor --keep 1-behaviour.sh` to lock (exit 0, a LOCK.json), got exit 1 and "onus: 1-behaviour.sh passes before the work. A check must fail now."
```
Now (0):
```
onus lock refuses --keep with no approach, with an approach that is not refactor, for a helper file, a missing file and a check of another sprint, for a kept check that fails now, when each check is kept, and when a check with no --keep passes now; each twin with the fault removed locks
```

### 9-verify-kept.mjs: pass

Before, at the lock (1):
```
not met: a behaviour check that passes now, kept, and a structure check that fails now: wanted `onus lock s --approach refactor --keep 1-behaviour.sh` to lock (exit 0, a LOCK.json), got exit 1 and "onus: 1-behaviour.sh passes before the work. A check must fail now."
```
Now (0):
```
onus verify passes a kept check that passes at the head (exit 0, 2 of 2), fails when the kept check fails at the head (exit 1, the check named), and gives tamper when the kept check changed after the plan commit (exit 2, the check named)
```
