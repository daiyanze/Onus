# Evidence: p1-call

**pass** · 4 of 4 checks pass · head 91d7548+changes · plan d955c3b · lock 575967ad19f9
2026-12-05T07:32:02.150Z · onus 0.10.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not verified: Step 2 of `skills/onus/SKILL.md` also reads the index (`skills/onus/approaches/INDEX.md`). (Check 1 reads the text of the skill; it cannot see an agent read the index.)
- not verified: A line fits: the author gets the `Proof` part with the brief, the writer copies the `Steps` into the task list. (Check 1 reads the skill's text; it cannot see what a subagent is given or what lands in a task list.)
- not verified: No line fits: no approach. (Check 1 reads the skill's text; it cannot see that an agent takes no approach.)
- not verified: A project's own: `.onus/approaches/`, read before the shipped ones. (Check 2 proves that `onus lock` accepts a project's own approach; the order of reading is seen only in the skill's text.)
- not verified: Each new rule in a script has a test. (Check 4 sees at least one passing test on the approach in the lock or the evidence; it cannot see that each new rule has its own test.)
- not verified: `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`. (Check 4 counts the lines and finds approach code in `onus-more.mjs`; it cannot see that no new code went elsewhere.)

## Request

> Sprint P1, part 2: the call (addition 9 of `docs/plans/assurance-layer.md`, section "Approaches").
> 
> - Step 2 of `skills/onus/SKILL.md` also reads the index (`skills/onus/approaches/INDEX.md`). A line fits: the author gets the `Proof` part with the brief, the writer copies the `Steps` into the task list. No line fits: no approach.
> - A project's own: `.onus/approaches/`, read before the shipped ones.
> - `LOCK` and the evidence name the approach.
> 
> Rules for this work:
> - Each new rule in a script has a test. `npm run check` passes.
> - `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`.
> - No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-skill-call.mjs: pass

Before, at the lock (1):
```
not met: step 2 of skills/onus/SKILL.md does not read approaches/INDEX.md: "2. **Workflow.** The project's own are in `.onus/workflows/`; look there first. Beside this file: `workflows/feature.md` for new behaviour, `bugfix.md` for a reported defect, `examine.md` to judge a PR or a diff. Read the one that fits and copy its Steps into your task list. A skipped step stays, with its reason."
```
Now (0):
```
skills/onus/SKILL.md step 2 reads approaches/INDEX.md, gives the author the approach's Proof, copies its Steps into the task list, says no line fits: no approach; step 4 locks with --approach
```

### 2-project-own.mjs: pass

Before, at the lock (1):
```
not met: LOCK.json of a sprint locked with --approach own-rename-way does not name it: {
  "version": 1,
  "sprint": "own",
  "request": "Write the file done.txt.",
  "tests": null,
  "files": {
    "1-done.mjs": "7230f1bfdebcf3b0bedfb40bebbfe90faed38b01b65acc340dd825f337cbab24",
    "REQUEST.md": "a7c29ac718daff7d5a4e98063f0330f4aa95b48b46cfb6a6fee954b73ab4033b"
  },
  "checks": [
```
Now (0):
```
a project's own approach in .onus/approaches/ is accepted by onus lock --approach and named in LOCK.json and the evidence; an unknown name is refused with its name; SKILL.md step 2 reads .onus/approaches/ before the shipped ones
```

### 3-lock-evidence.mjs: pass

Before, at the lock (1):
```
not met: LOCK.json of a sprint locked with --approach text-to-checks does not name it: {
  "version": 1,
  "sprint": "s1",
  "request": "Write the file done.txt.",
  "tests": null,
  "files": {
    "1-done.mjs": "7230f1bfdebcf3b0bedfb40bebbfe90faed38b01b65acc340dd825f337cbab24",
    "REQUEST.md": "a7c29ac718daff7d5a4e98063f0330f4aa95b48b46cfb6a6fee954b73ab4033b"
  },
  "checks": [
```
Now (0):
```
onus lock --approach text-to-checks writes the name into LOCK.json, onus verify writes it into the evidence, and a lock with no --approach names none
```

### 4-rules.mjs: pass

Before, at the lock (1):
```
not met: no passing test in scripts/*.test.mjs has "approach" and "lock" or "evidence" in its name (# cancelled 0 | # skipped 0 | # todo 0 | # duration_ms 193.999372)
```
Now (0):
```
3 test(s) on the approach in the lock or the evidence pass, npm test and npm run check pass, scripts/onus.mjs has 360 lines (360 at most), the skills are still onus, petition, spec, and package.json has no new dependency
```
