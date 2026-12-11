# Evidence: lead-two

**pass** · 3 of 3 checks pass · head 98823ef · plan 17a8a7a · lock 834ee235b060
2026-12-11T23:22:18.255Z · onus 0.25.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `f2c273515480c00579adb25a944cd2ced65cdb21`

Levels, stated by the author (no script sees if a check drives the real thing): 0 surface, 0 test, 3 structure.
Each check is a structure check: no check drives the real surface or runs a behaviour test.

Size: 31 lines added, 29 removed, 6 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: The skill `lead` costs less: it has two contexts, not three. (The checks read the wording of the skill. No bench is in the repository; `onus tokens` on a real run gives the cost.)
- not verified: `skills/lead/writer.md` is for the two cases: the lead as the writer, and a writer subagent. (Check 2 sees that the brief names the two cases; it cannot see that an agent reads it right.)

## Voided checks

- voided 3-docs.mjs: replaced by 4-docs.mjs; reason: its rule for README.zh-CN.md reads the text after the first `lead` of the file, which is in another paragraph; the page is right

## Request

> The skill `lead` costs less: it has two contexts, not three. The lead does the work itself, as the writer: it follows `skills/lead/writer.md`. Only the author stays a subagent with no context from the work. The lead starts a writer subagent only when the person asks for one, or in a sprint of more than one request. `skills/lead/writer.md` is for the two cases: the lead as the writer, and a writer subagent. `skills/onus/SKILL.md`, `README.md`, `README.zh-CN.md` and `docs/reference.md` do not say that `lead` always has a writer subagent, and they say that the cost of 4 to 6 times was with the writer subagent.

## Project tests: pass

`npm test`

## Passed

### 1-lead-is-writer.mjs: pass

Before, at the lock (1):
```
not met: skills/lead/SKILL.md tells the lead to start a writer subagent for each request
```
Now (0):
```
The skill lead tells the lead to do the work itself; the author stays a subagent; a writer subagent is for the person's ask or a sprint.
```

### 2-writer-brief.mjs: pass

Before, at the lock (1):
```
not met: skills/lead/writer.md does not name its two readers: the lead itself, or a subagent that the lead started
```
Now (0):
```
The writer's brief is for the lead itself and for a writer subagent, and marks the rules of a subagent.
```

### 4-docs.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/SKILL.md says that a writer subagent builds
```
Now (0):
```
skills/onus/SKILL.md, the two READMEs and docs/reference.md describe lead with one subagent, the author.
```
