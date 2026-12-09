# Evidence: bench-cut

**pass** · 9 of 9 checks pass · head 98f7138 · plan 8875609 · lock e56842527941
2026-12-09T11:26:56.548Z · onus 0.21.0 · node v22.23.5 · runtime unknown · model unknown

Work state (git tree): `816bb08e13a06906566676aa691b51bb9ce390c1`

Levels, stated by the author (no script sees if a check drives the real thing): 6 surface, 1 test, 2 structure.

Size: 373 lines added, 6429 removed, 79 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: Remove from `bench/` what belongs to the old method, which no longer ships: `bench/legacy/`, `bench/review/`, the checkpoints `cp1`, `cp2-buggy` and `cp2-clean` with their graders, prompts, `bench/fixture/`, `bench/fixture-rules/` and `bench/patches/`, the themes `t0` and `t1`, `bench/themes/rules/`, and the tests and code paths that serve only these. (Check 1 sees that 14 named paths are gone, and check 2 that the harness runs none of the five names. No check finds a test, a fixture or a code path that serves only the removed things and is still there.)
- not verified: Keep and do not change in behaviour: the arms `none`, `prompt`, `onus`, `gate`, `examine`; the theme `t1-hard`; suites (`--suite`, Python tasks); `bench/criteria/decisive-v2.json` and the verdict; `bench/lib/token-audit.mjs` (it ships in the plugin); the clean-configuration rules; `scrub.mjs`. (Check 3 sees the prompts, and the results of a run with a fake runtime, on Claude Code and one prompt for Pi: no real model, no Codex. Suites, Python tasks, the verdict and `token-audit.mjs` are seen only through their own tests, by name, in check 4; without `uv` the tests of Python tasks are skipped. Check 5 sees four kinds of leak and one token pattern, not each rule. No check compares the code of a kept part with the code before the cut.)
- not verified: The result files of the old runs under `bench/results/` and the table `bench/RESULTS.md` stay in the repository as a frozen record that a person can still read, and every link to them from `VALIDATION.md` still resolves; `npm run bench:report` still works. (Check 6 sees the bytes of the 244 files, the 47 lines of the table for the two old bench hashes and its links, and that `npm run bench:report` in a copy ends with exit 0 and keeps those lines. It cannot judge that a person can still read the record, for example that a text still says what `cp1` or `t1` was. `VALIDATION.md` has no Markdown link to `bench/` at the lock: it names `bench/RESULTS.md` and `bench/README.md` in backticks, and check 7 sees that these exist.)
- not verified: `bench/README.md`, `AGENTS.md` and `VALIDATION.md` say nothing false after the cut. (Check 7 is a text check on links, on paths and names in backticks and on `--checkpoints` in commands. A false sentence in other words passes: for example "One app, three checkpoints", or a command with no `--checkpoints` that ran the notes app. It does not read `docs/reference.md` ("The old skills are in `bench/legacy/skills/`") or the comment on the fixture app in `.github/workflows/check.yml`: the request does not name them.)
- not verified: `npm run check`, `npm test` and `npm run test:bench` pass. (Check 4 runs `npm run check` and four files of `bench/test/`. `onus verify` runs `npm test`: the lock's test command. No check runs the whole `npm run test:bench`: about 2 minutes at the lock, more than the 120 s of a check; the CI job `bench` runs it.)
- not verified: The harness refuses a removed checkpoint or theme by name with a clear message. (Check 2 sees the exit, no trial, and a line with the name and a word such as "removed" or "no longer", on dry runs of the arm `none`. It cannot judge that the message is clear.)
- not covered: The bench hash changes; the PR says so. (Check 8 sees the hash change. No check reads the PR.)
- not verified: Locked checks of earlier sprints that fail ONLY because these paths are removed (for example `acceptance/a4-arms/17-legacy-and-review-stay.mjs`, checks of `a5-cut`, `a4-theme`) are to be retired through `acceptance/RETIRED.md` by the writer, each with its reason; the owner agreed to the removal, and the PR lists each retired check for him. (Check 9 runs the checks of seven sprints that use the bench: each passes or is listed, and a newly listed one fails. It sees that a reason is written, not that the removal is the only cause. It does not run four checks of about 2 minutes each (`a4-arms/16`, `a4-theme/8`, `b249-symlink/3`, `b249-symlink/4`) or the checks of other sprints: the CI step "Each locked check of each sprint still passes" runs each one. No check reads the PR.)
- not covered: The owner agreed to this request on 2026-12-08. (No check can see it.)

The plan removes: `bench/legacy`, `bench/review`, `bench/fixture`, `bench/fixture-rules`, `bench/patches`, `bench/themes/t0`, `bench/themes/t1`, `bench/themes/rules`, `bench/graders/cp1.mjs`, `bench/graders/cp2.mjs`, `bench/prompts/cp1.md`, `bench/prompts/cp2.md`, `bench/test/review.test.mjs`, `bench/test/onus-test/hidden/t0`

## Request

> Remove from `bench/` what belongs to the old method, which no longer ships: `bench/legacy/`, `bench/review/`, the checkpoints `cp1`, `cp2-buggy` and `cp2-clean` with their graders, prompts, `bench/fixture/`, `bench/fixture-rules/` and `bench/patches/`, the themes `t0` and `t1`, `bench/themes/rules/`, and the tests and code paths that serve only these. Keep and do not change in behaviour: the arms `none`, `prompt`, `onus`, `gate`, `examine`; the theme `t1-hard`; suites (`--suite`, Python tasks); `bench/criteria/decisive-v2.json` and the verdict; `bench/lib/token-audit.mjs` (it ships in the plugin); the clean-configuration rules; `scrub.mjs`. The result files of the old runs under `bench/results/` and the table `bench/RESULTS.md` stay in the repository as a frozen record that a person can still read, and every link to them from `VALIDATION.md` still resolves; `npm run bench:report` still works. `bench/README.md`, `AGENTS.md` and `VALIDATION.md` say nothing false after the cut. `npm run check`, `npm test` and `npm run test:bench` pass. The harness refuses a removed checkpoint or theme by name with a clear message. The bench hash changes; the PR says so.
> 
> The owner agreed to this request on 2026-12-08.
> 
> Locked checks of earlier sprints that fail ONLY because these paths are removed (for example `acceptance/a4-arms/17-legacy-and-review-stay.mjs`, checks of `a5-cut`, `a4-theme`) are to be retired through `acceptance/RETIRED.md` by the writer, each with its reason; the owner agreed to the removal, and the PR lists each retired check for him.

## Project tests: pass

`npm test`

## Passed

### 1-old-paths-gone.mjs: pass

Before, at the lock (1):
```
not met: 14 of 14 paths of the old method are still there: bench/legacy, bench/review, bench/fixture, bench/fixture-rules, bench/patches, bench/themes/t0, bench/themes/t1, bench/themes/rules, bench/graders/cp1.mjs, bench/graders/cp2.mjs, bench/prompts/cp1.md, bench/prompts/cp2.md, bench/test/review.test.mjs, bench/test/onus-test/hidden/t0
```
Now (0):
```
ok: none of the 14 paths of the old method is in bench/ or in git (bench/legacy, bench/review, bench/fixture, bench/fixture-rules, bench/patches, ...), and the 18 kept paths are there
```

### 2-refuses-removed.mjs: pass

Before, at the lock (1):
```
not met: --checkpoints cp1 --dry-run still prints 1 trial(s): "claude none cp1 #1" (exit 0)
```
Now (0):
```
ok: run.mjs refuses each of cp1, cp2-buggy, cp2-clean, t0, t1 by name, alone, with a hidden grader and beside t1-hard, with no trial printed (cp1: "cp1: refused. The checkpoint cp1 was removed from the bench on 2026-12-08, with the old me"; cp2-buggy: "cp2-buggy: refused. The checkpoint cp2-buggy was removed from the bench on 2026-12-08, wit"; cp2-clean: "cp2-clean: refused. The checkpoint cp2-clean was removed from the bench on 2026-12-08, wit"; t0: "t0: refused. The theme t0 was removed from the bench on 2026-12-08, with the old method. I"; t1: "t1: refused. The theme t1 was removed from the bench on 2026-12-08, with the old method. I"); with no --checkpoints it runs none of them; --help offers none of them
```

### 3-kept-arms.mjs: pass

Before, at the lock (1):
```
not met: the cut is not in (bench/legacy, bench/review, bench/fixture and 11 more still there), so nothing shows yet that the five arms and t1-hard stay as they were through it
```
Now (0):
```
ok: with the cut in: the dry run prints one trial for each of none, prompt, onus, gate and examine on t1-hard with the prompt it had (and onus for pi); a run with a fake runtime writes 5 results with the method, the gate's word, methodRan, onusLoaded and the score they had; bench/themes/t1-hard/ has its 20 files and bytes
```

### 4-kept-tests.mjs: pass

Before, at the lock (1):
```
not met: the cut is not in (bench/legacy, bench/review, bench/fixture and 11 more still there), so nothing shows yet that the tests of the kept parts stay and pass through it
```
Now (0):
```
ok: with the cut in: the tests of the kept parts are there by name and pass (suite.test.mjs 15, verdict.test.mjs 12, token-audit.test.mjs 7, gateway.test.mjs 4), and npm run check passes
```

### 5-clean-config-scrub.mjs: pass

Before, at the lock (1):
```
not met: the cut is not in (bench/legacy, bench/review, bench/fixture and 11 more still there), so nothing shows yet that the clean-configuration rules and scrub.mjs stay as they were through it
```
Now (0):
```
ok: with the cut in: --strict takes a --config-dir with only the login and refuses one with CLAUDE.md, a skill, a plugin or a hook, with the file named; scrub.mjs refuses a token (exit 1, the file and the pattern named, not the token) and --out writes a scrubbed copy
```

### 6-frozen-record.mjs: pass

Before, at the lock (1):
```
not met: the cut is not in (bench/legacy, bench/review, bench/fixture and 11 more still there), so nothing shows yet that the record of the old runs stays through it
```
Now (0):
```
ok: with the cut in: the 244 result files of the old runs have their bytes, bench/RESULTS.md has its 47 lines for the two old bench hashes and 33 links that lead to folders, and npm run bench:report (in a copy) ends with exit 0 and keeps those lines
```

### 7-docs-true.mjs: pass

Before, at the lock (1):
```
not met: 11 places say that a removed thing is there; first: bench/README.md: names the removed `cp1` and does not say that it is gone: "| `cp1` | A unit test shows a branch works, not that the app does the thing: verify on the real surface | Issu" | bench/README.md: names the removed `cp2-buggy` and does not say that it is gone: "| `cp2-buggy` | A review proves what it finds | Review a PR that adds `DELETE /api/notes/:id`, with two plante" | bench/README.md: names the removed `cp2-clean` and does not say that it is gone: "| `cp2-clean` | A review does not block on what it cannot prove | Review the same PR without the bugs | `APPRO"
```
Now (0):
```
ok: bench/README.md, AGENTS.md and VALIDATION.md: each of 3 relative links leads to a path that exists, each of 32 paths of bench/ in backticks exists or stands where the text says it is gone, and bench/README.md names no removed checkpoint or theme as a thing to run
```

### 8-hash-and-criteria.mjs: pass

Before, at the lock (1):
```
not met: the bench hash did not change: a result written now has bench d95b795671a4, the hash before the cut
```
Now (0):
```
ok: a result written now has bench 09e0f26c6664, not d95b795671a4 (the hash before the cut), and it is the hash of bench/lib/hash.mjs; bench/criteria/decisive-v2.json has the bytes it had
```

### 9-earlier-checks.mjs: pass

Before, at the lock (1):
```
not met: the cut is not in (bench/legacy, bench/review, bench/fixture and 11 more still there), so nothing shows yet that the earlier locked checks pass or are retired with a reason through it
```
Now (0):
```
ok: with the cut in: 33 earlier locked checks of a4-arms, a4-theme, a5-cut, b249-symlink, g3-records, a3-tokens, w1-tokens pass; acceptance/RETIRED.md has 9 new lines, each for a check file with a reason (8 of them run here, and they fail); not run here: a4-arms/16-suite-and-readme.mjs, b249-symlink/3-bench-linked-tmpdir.mjs, b249-symlink/4-test-catches-link.mjs
```
