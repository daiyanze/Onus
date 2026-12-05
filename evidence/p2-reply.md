# Evidence: p2-reply

**pass** · 5 of 5 checks pass · head c4e3129 · plan 721a6d7 · lock 841af3d34249
2026-12-05T08:50:20.925Z · onus 0.11.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not verified: A workflow has a fifth part, `Reply`, after `Note`: the lines of the final report in the chat, 6 lines at most, the result line of `onus verify` first. (Checks 1 to 3 see `onus workflow` hold the form of the part; no check sees a final report in a chat.)
- not verified: `Note` stays: it is for the PR body. (Checks 1 and 2 see that a workflow with no `Note` is refused and that each shipped `Note` has text; they cannot see that a PR body follows it.)
- not verified: `onus workflow <file>` refuses a workflow with no `Reply`, a `Reply` of more than 6 lines, or a `Reply` that does not start with the result. (Check 3 uses a Reply of one line for each list item, with no line before the list; the result line is a line that names the result of `onus verify`. It does not fix how a wrapped line or a line before the list counts.)
- not verified: Step 8 of `skills/onus/SKILL.md` reports with the `Reply` part of the workflow. (Check 4 reads the text of step 8; it cannot see an agent report.)
- not verified: Each new rule in a script has a test. (Check 5 sees at least one passing test with "Reply" in its name; it cannot see that each of the three rules has its own test.)
- not verified: `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`. (Check 5 counts the lines and looks for the word `Reply` in the two scripts; it cannot see that no other new code went elsewhere.)
- not verified: No new skill, no new dependency. (Check 5 compares the skill folders and the `package.json` dependency lists with a copy taken before the work; it does not look at imports.)

## Request

> Sprint P2, part 2: reply (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Reply").
> 
> - A workflow has a fifth part, `Reply`, after `Note`: the lines of the final report in the chat, 6 lines at most, the result line of `onus verify` first. `Note` stays: it is for the PR body. A workflow is still 40 lines at most.
> - `TEMPLATE.md`, `feature.md`, `bugfix.md`, `examine.md` and `sprint.md` in `skills/onus/workflows/` get their `Reply` part.
> - `onus workflow <file>` refuses a workflow with no `Reply`, a `Reply` of more than 6 lines, or a `Reply` that does not start with the result.
> - Step 8 of `skills/onus/SKILL.md` reports with the `Reply` part of the workflow.
> 
> Rules for this work:
> - Each new rule in a script has a test. `npm run check` passes.
> - `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`.
> - No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-fifth-part.mjs: pass

Before, at the lock (1):
```
not met: a file with Reply before Note: wanted an exit that is not 0 from `onus workflow`, got exit 0 and "workflow: ok, .onus/workflows/b1.md"
```
Now (0):
```
onus workflow passes 3 files with the five parts When, Proof, Steps, Note, Reply (one of 40 lines, one with a Reply of 6 lines) and fails Reply before Note, Reply with no Note, and 41 lines, each with output that names its fault
```

### 2-shipped-reply.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/workflows/TEMPLATE.md has the parts "When, Proof, Steps, Note"; wanted When, Proof, Steps, Note, Reply, once each and in this order
```
Now (0):
```
each of TEMPLATE.md, feature.md, bugfix.md, examine.md, sprint.md in skills/onus/workflows/ has ## Reply after ## Note with 1 to 6 lines (TEMPLATE.md 3, feature.md 4, bugfix.md 3, examine.md 3, sprint.md 3), is 40 lines at most, and passes onus workflow (exit 0), as do all 5 files of the folder
```

### 3-refuses-reply.mjs: pass

Before, at the lock (1):
```
not met: a workflow with no Reply: wanted an exit that is not 0 from `onus workflow`, got exit 0 and "workflow: ok, .onus/workflows/r1.md"
```
Now (0):
```
onus workflow passes a workflow whose Reply starts with the result line, and refuses (exit not 0, the fault named) one with no Reply, one with a Reply of 7 lines, one with the result line second, and one with no result line
```

### 4-skill-step-8.mjs: pass

Before, at the lock (1):
```
not met: step 8 of skills/onus/SKILL.md does not name the Reply part of the workflow: "8. **Merge.** Merge when you have the right and each status on the head commit is green; with the gate, that includes `onus / verify`. Else leave the PR open. Report in two lines: the result, and the link."
```
Now (0):
```
step 8 of skills/onus/SKILL.md reports with the Reply part of the workflow, and gives no size of its own for the report (3 lines of text)
```

### 5-rules.mjs: pass

Before, at the lock (1):
```
not met: no passing test in scripts/*.test.mjs has "Reply" in its name (node --test --test-name-pattern=Reply: # cancelled 0 | # skipped 0 | # todo 0 | # duration_ms 294.123976)
```
Now (0):
```
5 test(s) on Reply pass, npm test and npm run check pass, scripts/onus.mjs has 360 lines (360 at most) and onus-more.mjs holds the Reply code, the skills are still onus, petition, spec, and package.json has no new dependency
```
