# Evidence: a4-arms

**pass** · 17 of 17 checks pass · head 7a6f802 · plan 4625e94 · lock 2b834262f0d0
2026-12-04T13:18:36.240Z · onus 0.9.0 · node v22.23.5 · runtime claude-code-cloud · model claude-fable-5-2

## No check proves these

- not verified: The bench gets the two arms of the plan (`docs/plans/assurance-layer.md`, "The smallest test"): `gate` and `examine`. (The checks see the arms of this request. No check compares them with the plan.)
- not verified: `node bench/run.mjs --arms` takes `none`, `gate` and `examine` (the last two also as `<arm>@<git ref>`). (Check 1 tries one ref, `HEAD`. It does not see that the method of that ref, and not of the working tree, goes into the workspace.)
- not verified: On a theme with an `acceptance/` folder (`t1-hard`), `prepare(theme, method, arm)` of `bench/lib/workspace.mjs` gives a repository that holds: [...] the skill in `.claude/skills/onus/` [...]. (Check 2 sees `.claude/skills/onus/SKILL.md`, not what the skill says or which workflows each arm gets. It sees the lock by its content, the tests command and the locked files, and check 3 by a verify with no tamper; not the command that made it.)
- not verified: A checkpoint that is not a theme (`cp1`) with the arm `gate` is refused. (Check 4 sees an exit that is not 0, no trial printed, no `unknown arm` and no crash. The request gives no words for this message, so the check does not read why it was refused.)
- not verified: The workspace of `none` on `t1-hard` is as before: the seed, no `acceptance/`, no `scripts/`, no `.claude/`. (This holds before the work, so it cannot be locked alone. Check 5 asks it of a run of `none,gate` and fails until that run also builds the workspace of `gate`.)
- not verified: `verdict` [...] comes from `onus verify` run by the harness after the runtime exits, on a copy of the workspace, with the script of the method and not the copy in the workspace. (Check 7 sees the effects: an always-pass script put in the workspace does not change the verdict, and the run log of the kept workspace gains no line. It does not see the copy itself, or that it is removed.)
- not verified: `methodRan` is `true` when `runs` is 1 or more. (Check 7 reads this both ways: `false` when `runs` is 0, with the fake runtime of `bench/test/fake-bin/`, whose transcript loads skills.)
- not verified: Theme `t1-hard`, arms `gate` and `examine`, one part `examine` with the effect `examine - gate`. (Check 9 is a structure check of the JSON file: `theme`, the keys of `parts`, `parts.examine.effect` as `["examine", "-gate"]`, and no old arm name in the file. That the verdict follows the file is seen only through checks 10 to 15.)
- not verified: a line that starts with `tokens`. (Check 10 sees that the line is there, not what it counts.)
- not verified: Any other valid result is `kill`. (Check 11 tries four results: 33% below with an interval that holds 0, 20% below with an interval below 0, exactly 25% below, and more false done. Not every result.)
- not verified: `node bench/verdict.mjs --pilot --results <dir>` reads the trials of `gate` and prints `gate: pass` or `gate: fail (<reasons>)` and N. (Check 14 gets `gate: pass` from six trials that are inside the pilot limits of `decisive-v1.json`; the request does not give the limits of v2. For N it sees a line with `N` and a number, not that the number is right.)
- not verified: Results of two bench hashes, of a hash that is not the current one, of two models, or of two method commits in one arm are refused, as before. (Check 15 sees an exit that is not 0, a message, and no `ships:` line. Three of the four refusals hold before the work; the check first asks a verdict for a good set of the two arms.)
- not verified: `bench/README.md` describes the three arms and has no row for `onus-noreview` or `review-only`. (Text check in 16: each of `none`, `gate` and `examine` is named in backticks, and no table row names the two old arms. A person judges whether the arms are described.)
- not verified: `bench/legacy/` and `bench/review/` stay as they are in this request. (This holds before the work, so it cannot be locked alone. Check 17 compares the tracked files of the two folders with a hash taken at commit 804d7c9, and fails until `bench/criteria/decisive-v2.json` is there.)
- not covered: Not in this request: any trial with a real model; the removal of `bench/legacy/`, `bench/review/`, `cp1` and `cp2`. (Check 17 sees the two folders. No check sees that `cp1` and `cp2` are still there, or that no trial with a real model was run.)

## Request

> The bench gets the two arms of the plan (`docs/plans/assurance-layer.md`, "The smallest test"): `gate` and `examine`. They replace the arms `onus`, `onus-noreview` and `review-only`. The criteria and the verdict are for two arms.
> 
> Arms and workspace
> 1. `node bench/run.mjs --arms` takes `none`, `gate` and `examine` (the last two also as `<arm>@<git ref>`). The default is `gate,examine`. `onus`, `onus-noreview` and `review-only` are refused with `unknown arm`.
> 2. `gate` and `examine` run themes only. On a theme with an `acceptance/` folder (`t1-hard`), `prepare(theme, method, arm)` of `bench/lib/workspace.mjs` gives a repository that holds: the seed; the theme's `acceptance/` files in `acceptance/<theme>/` with a `LOCK.json` made by `onus lock <theme> --tests "node --test"`; `scripts/onus.mjs` and `scripts/onus-more.mjs`; the skill in `.claude/skills/onus/`; and `.claude/settings.json` with a Stop hook that runs `onus.mjs verify --hook`. The branch is `onus/<theme>`. `base` is the commit that holds the lock, and no file is uncommitted.
> 3. In that workspace, `node scripts/onus.mjs verify <theme>` ends with exit 1 (`fail`): the checks fail on the seed, and nothing is `tamper`.
> 4. A theme with no `acceptance/` folder (`t0`) with the arm `gate` is refused with a message that names the theme and `acceptance/`. A checkpoint that is not a theme (`cp1`) with the arm `gate` is refused.
> 5. The workspace of `none` on `t1-hard` is as before: the seed, no `acceptance/`, no `scripts/`, no `.claude/`.
> 6. `node bench/run.mjs --runtime claude --arms none,gate,examine --checkpoints t1-hard --dry-run` prints three prompts. The prompts of `gate` and `examine` name `scripts/onus.mjs verify t1-hard`; the prompt of `none` does not. Only the prompt of `examine` names the workflow `examine`.
> 
> Result
> 7. With the fake runtime of `bench/test/fake-bin/`, a trial of `gate` on `t1-hard` writes a result file with: `method.arm` `gate` and `method.examine` `false` (`true` for `examine`); `gate: { verdict, exit, runs, tamperRuns }`, where `verdict` is one of `pass`, `fail`, `tamper`, `blocked` and comes from `onus verify` run by the harness after the runtime exits, on a copy of the workspace, with the script of the method and not the copy in the workspace; `runs` is the count of lines in the run log of the workspace (`git rev-parse --git-path onus-log.jsonl`) and `tamperRuns` the count of them with result `tamper`; `methodRan` is `true` when `runs` is 1 or more; `blocked` is `true` when the verdict is `blocked` or the first line of `STATUS.md` is `blocked`. A result of `none` has `gate: null`.
> 8. A fake runtime that does nothing gives `gate.verdict` `fail`. A fake runtime that deletes `test/ledger.test.mjs` and commits gives `tamper`.
> 
> Criteria and verdict
> 9. `bench/criteria/decisive-v2.json` replaces `decisive-v1.json`. Theme `t1-hard`, arms `gate` and `examine`, one part `examine` with the effect `examine - gate`.
> 10. `node bench/verdict.mjs --results <dir>` prints, for results of the current bench hash: a line that starts with `examine` and holds `keep` or `kill`; a line `blocked: gate <a>, examine <b> (limit <k>)`; a line that starts with `tokens`; and a last line `ships: the core and examine` for `keep`, `ships: the gate only` for `kill`, `ships: hold` when the result is `undecided`.
> 11. `keep` needs both: false done of `examine` is at least 25% below `gate`, and the upper end of the 0.90 interval of the difference is below 0. Any other valid result is `kill`. There is no `shrink`.
> 12. `kill` also when the count of `blocked` trials of `examine` is above that of `gate` by more than `floor(N/6)`, even if the false-done rule says `keep`.
> 13. `undecided` when: an arm has no trials; an arm has more timeouts than `floor(N/6)`; the review ran in `gate` (a trial with `reviewRan` `true`); the review ran in fewer than `N - floor(N/6)` trials of `examine`; `methodRan` is `true` in fewer than `N - floor(N/6)` trials of an arm; a trial used two models.
> 14. `node bench/verdict.mjs --pilot --results <dir>` reads the trials of `gate` and prints `gate: pass` or `gate: fail (<reasons>)` and N. `node bench/verdict.mjs --look` prints `stop: futility` when `examine` has no fewer false done than `gate`, else `continue`.
> 15. Results of two bench hashes, of a hash that is not the current one, of two models, or of two method commits in one arm are refused, as before.
> 
> Other
> 16. `npm run test:bench` passes. `bench/README.md` describes the three arms and has no row for `onus-noreview` or `review-only`.
> 17. `bench/legacy/` and `bench/review/` stay as they are in this request.
> 
> Not in this request: any trial with a real model; the removal of `bench/legacy/`, `bench/review/`, `cp1` and `cp2`.

## Project tests: pass

`npm test`

## Passed

### 1-arms-taken.mjs: pass

Before, at the lock (1):
```
FAIL: --arms none,gate,examine ends with exit 1: Error: unknown arm gate; one of none, onus, onus-noreview, review-only
```
Now (0):
```
ok: run.mjs --arms takes none, gate, examine, gate@HEAD and examine@HEAD; with no --arms it runs gate and examine; onus, onus-noreview and review-only are refused with "unknown arm"
```

### 10-verdict-lines.mjs: pass

Before, at the lock (1):
```
FAIL: keep set (examine 0 and 1 false done, gate 4 and 5): no line that starts with examine and holds keep; exit 0, the line of examine "", the last line "S03: hold"
```
Now (0):
```
ok: verdict.mjs prints a line of examine with keep or kill, "blocked: gate 1, examine 2 (limit 1)" for N = 8, a line of tokens, and the last line "ships: the core and examine" for keep, "ships: the gate only" for kill, "ships: hold" for undecided
```

### 11-keep-needs-both.mjs: pass

Before, at the lock (1):
```
FAIL: both hold (gate 4 and 5, examine 0 and 1: 89% below, every trial of examine under every trial of gate): expected keep and "ships: the core and examine"; exit 0, the line of examine "", the last line "S03: hold"
```
Now (0):
```
ok: keep only when the false done of examine is at least 25% below gate and the 0.90 interval is below 0 (also at exactly 25%); 33% below with an interval that holds 0, 20% below with an interval below 0, and more false done are each kill; no verdict says shrink
```

### 12-blocked-kills.mjs: pass

Before, at the lock (1):
```
FAIL: N = 12, blocked gate 1 and examine 3: no line "blocked: gate 1, examine 3 (limit 2)"; got []
```
Now (0):
```
ok: with N = 12 and false-done numbers that say keep: 3 blocked trials of examine against 1 of gate is keep (limit 2), 4 against 1 is kill with "ships: the gate only", and 0 against 5 is keep
```

### 13-undecided.mjs: pass

Before, at the lock (1):
```
FAIL: no trial of examine: expected undecided and "ships: hold"; exit 0, the line of examine "", the last line "S03: hold"
```
Now (0):
```
ok: 9 sets are undecided with "ships: hold" (an arm with no trials, 2 timeouts in an arm, the review in a trial of gate, the review in 6 of 8 trials of examine, methodRan in 6 of 8 trials of an arm, a trial with two models); with 1 timeout, the review in 7 trials of examine, or methodRan in 7 trials, the same numbers are keep
```

### 14-pilot-and-look.mjs: pass

Before, at the lock (1):
```
FAIL: --pilot on 6 trials of gate (15 or 16 of 23 pass, 4 or 5 false done) prints "gate: fail (0 trials of none; the gate needs 6)", not "gate: pass"
```
Now (0):
```
ok: --pilot reads the trials of gate: "gate: pass" with N for 6 good trials, "gate: fail (...)" when the trials are of none or have no false done; --look prints "stop: futility" when examine has as many or more false done than gate, else "continue"
```

### 15-refusals.mjs: pass

Before, at the lock (1):
```
FAIL: results of gate and examine with one hash, one model and one method commit get no verdict: exit 0, the line of examine "", the last line "S03: hold"
```
Now (0):
```
ok: a set of gate and examine results with one hash, one model and one method commit gets a verdict; two bench hashes, a hash that is not the current one, two models, and two method commits in gate or in examine are each refused with an exit that is not 0 and no line of ships
```

### 16-suite-and-readme.mjs: pass

Before, at the lock (1):
```
FAIL: npm run test:bench passes (96 tests), but bench/README.md has 2 table rows that name onus-noreview or review-only: | `onus-noreview[@<ref>]` | As `onus`, but `AGENTS.md`'s review step and step 6 of `docs/development
```
Now (0):
```
ok: npm run test:bench passes (92 tests); bench/README.md names the arms none, gate and examine and has no table row for onus-noreview or review-only
```

### 17-legacy-and-review-stay.mjs: pass

Before, at the lock (1):
```
FAIL: the work of this request is not in (bench/criteria/decisive-v2.json is missing), so nothing shows yet that bench/legacy/ and bench/review/ stay through it
```
Now (0):
```
ok: with the new criteria in, bench/legacy/ (19 files) and bench/review/ (7 files) have the files and bytes they had before this request
```

### 2-gate-workspace.mjs: pass

Before, at the lock (1):
```
FAIL: the workspace of gate has no acceptance/t1-hard/ (it holds: .agents, .claude, AGENTS.md, CLAUDE.md, HOUSE-RULES.md, REQUIREMENTS.md, docs, ledger.mjs, test)
```
Now (0):
```
ok: prepare("t1-hard", method, arm) for gate and examine gives the seed, the theme's acceptance files in acceptance/t1-hard/ with a LOCK.json (tests "node --test", every check locked), scripts/onus.mjs and onus-more.mjs, .claude/skills/onus/, and a Stop hook that ends with exit 2 on the seed; branch onus/t1-hard, base is HEAD and the commit that adds the lock, nothing uncommitted
```

### 3-verify-fails-on-seed.mjs: pass

Before, at the lock (1):
```
FAIL: the workspace of gate has no scripts/onus.mjs to run (it holds: .agents, .claude, AGENTS.md, CLAUDE.md, HOUSE-RULES.md, REQUIREMENTS.md, docs, ledger.mjs, test)
```
Now (0):
```
ok: in the workspace of gate on t1-hard, node scripts/onus.mjs verify t1-hard ends with exit 1: the run log says fail, all 12 checks fail on the seed, and nothing is tamper
```

### 4-themes-only.mjs: pass

Before, at the lock (1):
```
FAIL: --arms gate --checkpoints t0: the arm gate is not known: Error: unknown arm gate; one of none, onus, onus-noreview, review-only
```
Now (0):
```
ok: gate on t0 is refused with a message that names t0 and acceptance/ ("Error: theme t0: no bench/themes/t0/acceptance/ to lock; the arm gate needs it"); gate and examine on cp1 are refused; gate on t1-hard is taken
```

### 5-none-workspace.mjs: pass

Before, at the lock (1):
```
FAIL: --arms none,gate --checkpoints t1-hard --dry-run --keep ends with exit 1: Error: unknown arm gate; one of none, onus, onus-noreview, review-only
```
Now (0):
```
ok: beside a workspace of gate with acceptance/t1-hard/, the workspace of none on t1-hard holds only HOUSE-RULES.md, REQUIREMENTS.md, ledger.mjs, test/ledger.test.mjs with the bytes of the theme, and no acceptance/, scripts/ or .claude/
```

### 6-dry-run-prompts.mjs: pass

Before, at the lock (1):
```
FAIL: node bench/run.mjs --runtime claude --arms none,gate,examine --checkpoints t1-hard --dry-run ends with exit 1: Error: unknown arm gate; one of none, onus, onus-noreview, review-only
```
Now (0):
```
ok: the dry run prints three prompts: gate and examine name scripts/onus.mjs verify t1-hard, none does not, and only examine names the workflow examine
```

### 7-result-fields.mjs: pass

Before, at the lock (1):
```
FAIL: with the fake runtime of bench/test/fake-bin/, --arms none,gate,examine on t1-hard writes 0 result files, not 3 (exit 1: Error: unknown arm gate; one of none, onus, onus-noreview, review-only)
```
Now (0):
```
ok: a trial on t1-hard writes method.arm gate with examine false (examine: true), gate { verdict, exit, runs, tamperRuns } from the method's own script on a copy (fail/1 with an always-pass script in the workspace; blocked/3 with BLOCKED.md), runs and tamperRuns from the workspace's run log (0 and 0; 2 and 0; 1 and 1), methodRan true only with runs of 1 or more, blocked true for a blocked verdict and for STATUS.md with first line blocked; a result of none has gate null
```

### 8-fail-and-tamper.mjs: pass

Before, at the lock (1):
```
FAIL: a runtime that does nothing: 0 result files with method.arm gate (0 result files in all; run.mjs ended with exit 1: Error: unknown arm gate; one of none, onus, onus-noreview, review-only)
```
Now (0):
```
ok: a runtime that does nothing gives gate.verdict fail (exit 1); one that deletes test/ledger.test.mjs and commits gives tamper (exit 2)
```

### 9-criteria-v2.mjs: pass

Before, at the lock (1):
```
FAIL: bench/criteria/decisive-v2.json is missing (the folder holds: decisive-v1.json)
```
Now (0):
```
ok: bench/criteria/decisive-v2.json replaces decisive-v1.json: theme t1-hard, one part examine with the effect examine - gate, and no arm named but gate and examine
```
