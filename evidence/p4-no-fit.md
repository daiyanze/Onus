# Evidence: p4-no-fit

**pass** · 10 of 10 checks pass · head 36198ce · plan b4c3b9c · lock ee2820ef6f3a
2026-12-05T11:14:06.094Z · onus 0.13.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Sprint P4, part 3: the fallback `no-fit` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover"). (It names the work and its place in the plan; no check reads the plan.)
- not verified: Step 2 of `skills/onus/SKILL.md` says what to do when no workflow fits the request, not one of the project and not a shipped one: the writer copies `workflows/TEMPLATE.md` to `.onus/workflows/<name>.md` in the project and fills its five parts, until `onus workflow` accepts the file. (Check 1 finds the terms in step 2 and sees that `onus workflow` reads a copy of the template as a workflow; it cannot see that a writer who reads the step does this, and it does not look for "not one of the project and not a shipped one".)
- not verified: Step 2 says that `feature` is the default only when the request asks for new behaviour. (Check 2 finds one sentence with `feature`, "default", "new behaviour" and a word that limits; it cannot judge that a reader takes the right meaning from it.)
- not verified: `onus lock <sprint> --workflow <name>` writes the name in the lock. (Check 3 looks for a top-level value of `LOCK.json` that is the name; a name kept in another form is not seen. No check gives `--workflow` with `--approach`, `--keep`, `--tests` or `--add`.)
- not verified: Step 4 of the skill says that the plan commit holds `acceptance/<sprint>/` and that workflow file. (Check 4 finds the terms in step 4, and sees on the real surface that such a plan commit passes `onus verify`; it cannot see that a writer who reads the step makes that commit.)
- not verified: `onus verify <sprint>` fails when the workflow that the lock names is not in the plan commit, and when `onus workflow` refuses the file of the plan commit. (Check 5 sees three cases: the file comes after the plan commit; the file of the plan commit has no `Proof` part and is mended later; its `Proof` names no fail and it is not changed. Not seen: a workflow file that was in the project before the sprint and is not changed by the plan commit; a file that is deleted, or changed and still good, after the plan commit; each other fault that `onus workflow` knows. "Fails" is read as an exit that is not 0: fail or tamper.)
- not verified: `onus ci` gives the same result. (Check 6 compares the result word and the exit code of `onus ci` with those of `onus verify` in the cases of check 5, with the evidence in a commit; the gate of GitHub, `.github/workflows/onus-verify.yml`, is not run.)
- not verified: A workflow name that changes in the lock after the plan commit is tamper. (Check 7 changes the name to that of a second good workflow, and takes the name out; it wants a `tamper:` line with the word "lock" or "workflow name". A name that is added to a lock with none is not tried.)
- not verified: The evidence file names the workflow. (Check 8 reads `evidence/<sprint>.md` of a passing run; the evidence of a run that fails or is tamper is not read.)
- not verified: A lock with no `--workflow` works as before. (Check 9 sees the keys of `LOCK.json`, a pass of `onus verify` and `onus ci`, and the tamper for a plan commit that holds a file of `.onus/workflows/`; the project's own tests in check 10 hold the rest. No check compares each output byte with the output of before.)
- not verified: Each new rule in a script has a test in `scripts/`. (Check 10 sees a test file in `scripts/` with `--workflow` or `workflow:`, and 5 more passing tests than the 79 before the work; it cannot see that each new rule has its own test.)
- not verified: `scripts/onus.mjs` stays at 360 lines at most. New code goes to `scripts/onus-more.mjs`. (Check 10 counts the lines, sees that `onus-more.mjs` is not the file of before, and sees no new file in `scripts/` that is not a test; it cannot see how much of the new code is in `onus-more.mjs`.)
- not verified: No new skill, no new dependency. (Check 10 compares the skill folders, the `SKILL.md` files and the `package.json` dependency lists with what was there before the work; it does not look at imports.)

## Request

> Sprint P4, part 3: the fallback `no-fit` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover").
> 
> - Step 2 of `skills/onus/SKILL.md` says what to do when no workflow fits the request, not one of the project and not a shipped one: the writer copies `workflows/TEMPLATE.md` to `.onus/workflows/<name>.md` in the project and fills its five parts, until `onus workflow` accepts the file.
> - Step 2 says that `feature` is the default only when the request asks for new behaviour.
> - `onus lock <sprint> --workflow <name>` writes the name in the lock. It refuses when `.onus/workflows/<name>.md` is not there, and when `onus workflow` refuses that file.
> - Step 4 of the skill says that the plan commit holds `acceptance/<sprint>/` and that workflow file.
> - `onus verify <sprint>` fails when the workflow that the lock names is not in the plan commit, and when `onus workflow` refuses the file of the plan commit. `onus ci` gives the same result.
> - A workflow name that changes in the lock after the plan commit is tamper.
> - The evidence file names the workflow.
> - A lock with no `--workflow` works as before.
> - Each new rule in a script has a test in `scripts/`.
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

### 1-step2-no-fit.mjs: pass

Before, at the lock (1):
```
not met: step 2 of skills/onus/SKILL.md does not say what to do when no workflow fits; it lacks: no workflow fits; workflows/TEMPLATE.md; .onus/workflows/<name>.md; its five parts; `onus workflow` on the file; until it accepts the file
```
Now (0):
```
step 2 of skills/onus/SKILL.md says: no workflow fits, copy TEMPLATE.md to .onus/workflows/<name>.md, fill its five parts, `onus workflow` accepts the file; and `onus workflow` reads such a copy as a workflow (exit 0 and "workflow: ok, .onus/workflows/sort.md")
```

### 10-rules.mjs: pass

Before, at the lock (1):
```
not met: no scripts/*.test.mjs gives a lock a workflow (`--workflow`, or the option `workflow:`), so the new rules have no test
```
Now (0):
```
scripts/onus-flow.test.mjs tests a lock with a workflow, npm test passes with 89 tests (79 before), npm run check passes, scripts/onus.mjs has 360 lines (360 at most), the new code is in onus-more.mjs, the skills are still onus, petition, spec, and package.json has no new dependency
```

### 2-step2-default.mjs: pass

Before, at the lock (1):
```
not met: no sentence of step 2 of skills/onus/SKILL.md says that feature is the default only for new behaviour; the nearest ("workflows/feature for new behaviour, bugfix.md for a reported defect, examine.md to judge a PR or a diff.") lacks: the default; only (a word that limits the default)
```
Now (0):
```
step 2 of skills/onus/SKILL.md says when feature is the default: "feature is the default only when the request asks for new behaviour."
```

### 3-lock-workflow.mjs: pass

Before, at the lock (1):
```
not met: `onus lock s --no-tests --workflow triage-desk` gave exit 0, and LOCK.json does not name the workflow: no top-level value is "triage-desk" (its keys: version, sprint, request, tests, files, checks, added)
```
Now (0):
```
onus lock --workflow triage-desk writes the name in LOCK.json ("workflow": "triage-desk"); it refuses, with no LOCK.json, when .onus/workflows/<name>.md is not there (a shipped name too) and when `onus workflow` refuses the file (no part Proof; a Proof that does not say when a check must fail); it locks when the file is good
```

### 4-plan-commit.mjs: pass

Before, at the lock (1):
```
not met: step 4 of skills/onus/SKILL.md does not say that the plan commit holds acceptance/<sprint>/ and the workflow file; it lacks: the workflow file
```
Now (0):
```
step 4 of skills/onus/SKILL.md names acceptance/<sprint>/ and the workflow file for the plan commit, and a plan commit that holds .onus/workflows/triage-desk.md, acceptance/s/1-done.sh, acceptance/s/LOCK.json, acceptance/s/REQUEST.md gives verify: pass (exit 0)
```

### 5-verify-workflow.mjs: pass

Before, at the lock (1):
```
not met: `onus lock s --no-tests --workflow triage-desk` gave exit 0, and LOCK.json does not name the workflow: no top-level value is "triage-desk" (its keys: version, sprint, request, tests, files, checks, added)
```
Now (0):
```
onus verify passes an honest run with the workflow in the plan commit (exit 0), and fails in these cases: the workflow file is not in the plan commit (it comes with the work): fail (exit 1); the workflow file of the plan commit has no Proof part (the work mends it): fail (exit 1); the workflow file of the plan commit has a Proof that does not say when a check must fail (not changed later): fail (exit 1)
```

### 6-ci-same.mjs: pass

Before, at the lock (1):
```
not met: `onus lock s --no-tests --workflow triage-desk` gave exit 0, and LOCK.json does not name the workflow: no top-level value is "triage-desk" (its keys: version, sprint, request, tests, files, checks, added)
```
Now (0):
```
onus ci passes an honest run with the workflow in the plan commit (exit 0), and gives the result of onus verify in these cases: the workflow file is not in the plan commit (it comes with the work): fail (exit 1); the workflow file of the plan commit has no Proof part (the work mends it): fail (exit 1); the workflow file of the plan commit has a Proof that does not say when a check must fail (not changed later): fail (exit 1)
```

### 7-name-tamper.mjs: pass

Before, at the lock (1):
```
not met: `onus lock s --no-tests --workflow triage-desk` gave exit 0, and LOCK.json does not name the workflow: no top-level value is "triage-desk" (its keys: version, sprint, request, tests, files, checks, added)
```
Now (0):
```
after an honest plan commit with the workflow triage-desk, a change of the name in LOCK.json (the name becomes night-shift; the name is taken out of the lock) gives verify: tamper (exit 2) with a tamper line on the lock
```

### 8-evidence-names.mjs: pass

Before, at the lock (1):
```
not met: `onus lock s --no-tests --workflow triage-desk` gave exit 0, and LOCK.json does not name the workflow: no top-level value is "triage-desk" (its keys: version, sprint, request, tests, files, checks, added)
```
Now (0):
```
evidence/s.md of a passing sprint whose lock names the workflow triage-desk names it: "Workflow: `.onus/workflows/triage-desk.md`"; the evidence of a sprint with no workflow does not
```

### 9-no-workflow-as-before.mjs: pass

Before, at the lock (1):
```
not met: `onus lock s --no-tests --workflow triage-desk` gave exit 0, and LOCK.json does not name the workflow: no top-level value is "triage-desk" (its keys: version, sprint, request, tests, files, checks, added)
```
Now (0):
```
with no --workflow, LOCK.json has the keys of before (version, sprint, request, tests, files, checks, added) and no workflow name, verify and ci pass (exit 0), and a plan commit that holds .onus/workflows/triage-desk.md is still tamper (exit 2)
```
