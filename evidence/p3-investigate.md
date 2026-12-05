# Evidence: p3-investigate

**pass** · 9 of 9 checks pass · head 41dae39 · plan a9f2e01 · lock 8127ddd3cd39
2026-12-05T10:09:57.973Z · onus 0.12.0 · node v22.23.5 · runtime claude-code · model claude-fable-5-2

## No check proves these

- not verified: `When`: a question; the result is a finding, no code change. (Check 2 finds the words "question", "finding" and a "no" beside "code"; it cannot judge that a reader takes the right meaning from them.)
- not verified: `Steps`, in this order: state the question; trace the code; run what answers the question; write the finding with its evidence in `findings/<sprint>.md`. (Check 3 sees four numbered steps and the key words of each in its place; it cannot see that a writer who follows them does these things.)
- not verified: Each claim in it has a command and a line that the command prints. (Check 4 reads the words of the `Proof` part; no check sees a real finding.)
- not verified: One check runs each command again and finds the line, and the same check fails when the diff from the plan commit touches a path outside `findings/` and `evidence/`. (Check 4 reads the words of the `Proof` part; it cannot see the check that an author writes from them in a real sprint.)
- not verified: The file says why one check holds both: the diff rule alone passes at the plan commit, and a check must fail there. (Check 4 finds one list item or paragraph with "diff", "plan commit", "pass", "fail" and "one", "same" or "both"; it cannot judge that the reason is stated right.)
- not verified: The file gives the form of a claim, so that the author and the writer agree: `- claim:`, then `command:` and `prints:` on the lines below it. (Check 5 finds the three lines in a row; it cannot see that an author and a writer read the form the same way.)
- not verified: `Do not`: the parts of the source that are not taken, each with its reason. (Check 6 sees 2 or more list items, each with more than a bare rule; the source is not in the repository, so no check sees that each item is a part of the source, or that its reason is true.)
- not verified: No text of the source is copied. (Check 7 compares runs of 8 words with hashes of the pstack files; it does not see a copied run of fewer than 8 words, or a copy with one word changed in each run.)
- not verified: No new skill, no new dependency. (Check 9 compares the skill folders, the `SKILL.md` files and the `package.json` dependency lists with what was there before the work; it does not look at imports.)

## Request

> Sprint P3, part 3: the approach `investigate` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover").
> 
> - `skills/onus/approaches/investigate.md` has the five parts of an approach (`When`, `Steps`, `Proof`, `Do not`, `Source`) and 60 lines at most. `onus workflow` accepts it.
> - `When`: a question; the result is a finding, no code change.
> - `Steps`, in this order: state the question; trace the code; run what answers the question; write the finding with its evidence in `findings/<sprint>.md`.
> - `Proof`: the finding is `findings/<sprint>.md`. Each claim in it has a command and a line that the command prints. One check runs each command again and finds the line, and the same check fails when the diff from the plan commit touches a path outside `findings/` and `evidence/`. The file says why one check holds both: the diff rule alone passes at the plan commit, and a check must fail there.
> - The file gives the form of a claim, so that the author and the writer agree: `- claim:`, then `command:` and `prints:` on the lines below it.
> - `Do not`: the parts of the source that are not taken, each with its reason. `Source`: pstack `investigation` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. No text of the source is copied.
> - `skills/onus/approaches/INDEX.md` has one line for the approach: its name and its `When`.
> 
> Rules for this work:
> - `npm run check` and `npm test` pass.
> - `scripts/onus.mjs` stays at 360 lines at most.
> - No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-accepted.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/investigate.md is not there
```
Now (0):
```
skills/onus/approaches/investigate.md has the five parts (When, Steps, Proof, Do not, Source) and 53 lines (60 at most); `onus workflow` accepts it as an approach (exit 0), and `onus lock --approach investigate` takes it in a new project
```

### 2-when.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/investigate.md is not there
```
Now (0):
```
the When part of skills/onus/approaches/investigate.md names a question, a finding as the result, and no code change: "a question; the result is a finding, no code change."
```

### 3-steps.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/investigate.md is not there
```
Now (0):
```
the Steps part of skills/onus/approaches/investigate.md has 4 numbered steps in the order of the request: 1 state the question; 2 trace the code; 3 run what answers the question; 4 write the finding with its evidence in findings/<sprint>.md
```

### 4-proof.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/investigate.md is not there
```
Now (0):
```
the Proof part of skills/onus/approaches/investigate.md names findings/<sprint>.md, a command and a printed line for each claim, one check that runs each command again and fails on a diff outside findings/ and evidence/, and the reason: the diff rule alone passes at the plan commit
```

### 5-claim-form.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/investigate.md is not there
```
Now (0):
```
skills/onus/approaches/investigate.md gives the form of a claim at lines 24 to 26: "- claim: <one sentence>" / "command: <a command that a reader can run from the root>" / "prints: <one line of its output>"
```

### 6-do-not.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/investigate.md is not there
```
Now (0):
```
the Do not part of skills/onus/approaches/investigate.md has 4 list items, each with the thing not taken and a reason
```

### 7-source-no-copy.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/investigate.md is not there
```
Now (0):
```
the Source part of skills/onus/approaches/investigate.md names pstack investigation (cursor/plugins at a0ddd1a) for the order of the steps, and the 307 words of the file hold no run of 8 words from pstack
```

### 8-index.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/investigate.md is not there
```
Now (0):
```
skills/onus/approaches/INDEX.md has one line for investigate with its When ("a question; the result is a finding, no code change"), and `onus workflow` accepts `Uses: investigate` in a new project
```

### 9-rules.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/approaches/investigate.md is not there
```
Now (0):
```
with skills/onus/approaches/investigate.md in place, npm run check passes and npm test passes (79 tests), scripts/onus.mjs has 360 lines (360 at most), the skills are still onus, petition, spec, and package.json has no new dependency
```
