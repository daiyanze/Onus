# Evidence: slim-core

**pass** · 6 of 6 checks pass · head 81eb8cb · plan cb0c9f4 · lock ab05e375c9a6
2026-12-12T06:34:12.060Z · onus 0.26.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `ccbcfef4390c00eb4d47383cd862cb1fecccff41`

Size: 145 lines added, 4101 removed, 46 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not covered: MUST stay working, unchanged in behaviour (the core). (No check of this sprint can fail before the work for it. The 20 kept sprints' locked checks (the CI step of `check.yml`) and `npm test` (`--tests` of this lock) hold it.)
- not covered: .github/workflows/onus-verify.yml (reusable workflow) — keep byte-identical unless unavoidable. (It is so before the work; the diff of the PR shows it.)
- not covered: verify each by grep before deleting, and say what you kept and why. (The report says it.)
- not covered: Keep the number of retired checks as small as possible; never retire a check that proves a core feature. (The report lists each line added to RETIRED.md with its reason.)
- not covered: `onus run` and `onus probe` — your call. Report what you decided. (Check 2 sees `onus run` gone; `onus probe` stays, because onus-verify.yml calls it.)
- not verified: Removing a field from the lock must not make existing LOCK.json files of the 20 kept sprints fail verification or tamper checks. (The test "each lock of this repository gives no fault of the lock chain" and `onus ci` see the locks of this repository only, not those of an adopting project.)
- not verified: docs/reference.md shortened to the core. (Check 5 sees only that no removed feature is named.)

The plan removes: `scripts/check-agent-files.test.mjs`, `scripts/onus-brief.test.mjs`, `scripts/onus-examine.test.mjs`, `scripts/onus-flow.test.mjs`, `scripts/onus-keep.test.mjs`, `scripts/onus-levels.test.mjs`, `scripts/onus-opened.test.mjs`, `scripts/onus-tokens.test.mjs`

## Request

> GOAL: delete the non-core features of Onus and their tests/docs, to cut roughly 4,000–5,000 lines (repo is 281 files / 16,864 lines now; measure with `git ls-files | xargs cat | wc -l`). The owner chose this tier: KEEP all 20 locked sprints in acceptance/ and their evidence/ (do not delete any sprint folder or evidence file).
> 
> MUST stay working, unchanged in behaviour (the core):
> - /onus single-session acceptance: `onus lock` (incl. --tests/--no-tests, --add, --removes, --symptom, --confirm/--confirmed), `onus verify` (incl. --base, --timeout, --require-evidence, --fresh, --hook), tamper detection (chain/lock faults, test files deleted, foreign lock etc.), `onus ci` incl. --setup (setupFault lives in scripts/onus-probe.mjs), `--void --reason [--replace]`, check `// cwd:` / `// env:` lines, `// test:` lines (testFiles), acceptance/RETIRED.md (file and whole-sprint lines), `onus status`, the Stop hook (hooks/hooks.json, onusTurnUnlocked, --confirm waiting for person), .github/workflows/onus-verify.yml (reusable workflow) — keep byte-identical unless unavoidable.
> - /lead with two roles (lead does the work, author subagent writes checks): skills/lead/SKILL.md and skills/lead/writer.md if still used by lead.
> 
> DELETE (candidates; verify each by grep before deleting, and say what you kept and why):
> 1. skills/petition/ and .github/ISSUE_TEMPLATE/petition.yml; skills/spec/ (and specFaults/noteFaults in onus-more.mjs if only spec/notes use them — notes/ dir no longer exists).
> 2. scripts/check-agent-files.mjs + its test, and the bun / bun-with-yaml jobs in .github/workflows/check.yml; make `npm run check` just the version check (scripts/check-version.mjs) or something equally small. Drop devDependencies that become unused (markdown-it, yaml) and update package-lock.json accordingly (npm install --ignore-scripts).
> 3. `onus examine`, `onus brief`, `onus tokens` (scripts/onus-lead.mjs, scripts/token-audit.mjs) and their tests, unless /lead's two-role flow truly needs one; remove their usage lines/dispatch in onus.mjs/onus-more.mjs and the package.json "plugin" zip list.
> 4. Lock options --approach, --keep, --workflow and stated levels (levelRules/levelLines/statedLevel/levelFault), workflowFaults/approachFaults/usesFaults/keepRules etc., plus skills/lead/approaches/ and skills/lead/workflows/, and their tests. Rewrite skills/lead/SKILL.md so it no longer points at approaches/workflows but keeps the two-role method. Careful: removing a field from the lock must not make existing LOCK.json files of the 20 kept sprints fail verification or tamper checks (e.g. `fixedFields` compares approach/workflow fields — old locks may have them; keep reading them tolerant). If a field removal would break old locks, keep the minimal reading code.
> 5. `onus run` (the loop runner) and `onus probe --blocks`/`onus probe` itself if not core — your call, but ci --setup must keep working. Report what you decided.
> 6. docs/reference.md: shorten to the core, README.md and README.zh-CN.md: remove mentions of deleted features. AGENTS.md: update the list of skills/scripts. CONTRIBUTING.md is fine to keep.
> 
> LOCKED CHECKS: some locked checks of the 20 kept sprints read files or behaviour you delete (e.g. 8 checks read docs/reference.md, some read skills/lead/workflows or approaches). For each locked check that fails because of a deletion, add a line `- acceptance/<sprint>/<file>: <reason>` to acceptance/RETIRED.md (per-file, not whole sprints, unless every check of the sprint is about deleted features). Keep the number of retired checks as small as possible: prefer keeping a small piece over retiring a core-proof check. Never retire a check that proves a core feature listed above; if one blocks, stop and report it.

## Project tests: pass

`npm test`

## Passed

### 1-size.mjs: pass

Before, at the lock (1):
```
not met: the tracked files have 16864 lines (281 files), more than 13,164
```
Now (0):
```
The tracked files have 12911 lines in 255 files (16,864 before; at most 13,164).
```

### 2-gone.mjs: pass

Before, at the lock (1):
```
not met: still in the repository: skills/petition, skills/spec, skills/lead/approaches, skills/lead/workflows, .github/ISSUE_TEMPLATE/petition.yml, scripts/onus-lead.mjs, scripts/token-audit.mjs, scripts/check-agent-files.mjs, scripts/check-agent-files.test.mjs
```
Now (0):
```
onus examine, brief, tokens, run, spec, workflow, note each end with exit 1 and a usage that names none of them; 9 files and folders of the removed features are gone.
```

### 3-no-keep.mjs: pass

Before, at the lock (1):
```
not met: onus lock s1 --approach refactor --keep 1-kept.sh locked a check that passes before the work: locked: 2 checks, lock 7515a61753af. Commit acceptance/s1/ alone, before any work.
```
Now (0):
```
onus lock refuses a check that passes before the work, also with --approach refactor --keep, and writes no lock.
```

### 4-check-script.mjs: pass

Before, at the lock (1):
```
not met: the check script is "node scripts/check-agent-files.mjs --skills skills && node scripts/check-version.mjs", not "node scripts/check-version.mjs"
```
Now (0):
```
npm run check runs the version check alone and passes; no Bun job, no markdown-it; the plugin packs the three core scripts only.
```

### 5-docs.mjs: pass

Before, at the lock (1):
```
not met: README.md names a removed command: "onus run"
```
Now (0):
```
8 documents name no removed command, flag, skill, workflow, approach or script; AGENTS.md names the skills onus and lead.
```

### 6-lead.mjs: pass

Before, at the lock (1):
```
not met: skills/lead/SKILL.md still names "the workflow file"
```
Now (0):
```
skills/lead/SKILL.md keeps the author subagent and the lead as the writer; it and writer.md name no approach, workflow file or onus brief.
```
