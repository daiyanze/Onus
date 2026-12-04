# Evidence: a1-skill

**pass** · 4 of 4 checks pass · head 61453bc · plan daabbbd · lock 796ba07b4faf
2026-12-04T08:37:51.351Z · onus 0.5.0 · node v22.23.5 · runtime claude-code-cloud · model claude-fable-5-2

## Request

> Issue #129: Skill `onus` and the workflow `feature`.
> 
> What:
> - `skills/onus/SKILL.md`, 80 lines at most: a subagent with no writer context writes the checks; `onus lock`; the plan commit; the writer builds; `onus verify`; the evidence goes in the PR.
> - `skills/onus/workflows/feature.md`, 40 lines at most, four parts: When, Proof, Steps, Note.
> 
> Owner's additions:
> - The skill holds steps only. A rule that `onus verify` already holds is not written again in the skill.
> - The checks are written by a subagent with no writer context; the writer never writes the checks.
> 
> Done when:
> - One real request in `onus-test` goes from `/onus` to a merged PR with its evidence, with no person in the run.
> - The skill holds steps only: a rule that `onus verify` holds is not written again in the skill.
> - `npm run check` passes with the new skill.
> 
> Not in this issue: `bugfix`, `examine`, the spec survey, the sprint note, removal of the old skills.

## Passed

### 1-skill-steps.mjs: pass

Before, at the lock (1):
```
FAIL: skills/onus/SKILL.md is missing
```
Now (0):
```
ok: skills/onus/SKILL.md has 73 lines (80 at most) and names the subagent, onus lock, the plan commit, the writer, onus verify, and the evidence in the PR
```

### 2-feature-workflow.mjs: pass

Before, at the lock (1):
```
FAIL: skills/onus/workflows/feature.md is missing
```
Now (0):
```
ok: skills/onus/workflows/feature.md has 32 lines (40 at most) and the four parts When, Proof, Steps, Note, in order and not empty
```

### 3-steps-only.mjs: pass

Before, at the lock (1):
```
FAIL: skills/onus/SKILL.md is missing
```
Now (0):
```
ok: skills/onus/SKILL.md is 8 numbered steps and does not restate verify's exit codes, tamper rules, BLOCKED.md fields, no-progress stop or test-file rule
```

### 4-npm-check.mjs: pass

Before, at the lock (1):
```
FAIL: skills/onus/SKILL.md is missing: there is no new skill to check
```
Now (0):
```
ok: the check script passes with skills/onus/SKILL.md present: node skills/charter/templates/scripts/check-agent-files.mjs --skills skills && node scripts/check-version.mjs
```
