# Evidence: claude-confirmed

**pass** · 4 of 4 checks pass · head e4ba22f · plan 1a41b7c · lock a89d4d71d523
2026-12-07T06:33:28.850Z · onus 0.20.0 · node v26.7.0 · runtime unknown · model unknown

Levels: no level is stated by the checks (a lock of before the level rule).

Size: 15 lines added, 12 removed, 4 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: The proof is the runtime trial of `docs/trial/README.md`, run on 2026-12-07 with Claude Code 2.1.323 and Onus 2742c50: run 1 gave `pass` after 1 start, run 2 gave `pass` after 0 starts, run 3 gave `pass after 2 starts` (start 2 was the continue), and the measure step found no Onus skill or hook in the runtime's context. (Check 4 only sees that each file points to the trial. No check can see the real runs; their results come from the person's report.)
- not verified: Codex stays not confirmed: it did not run. (Checks 1 to 3 see that the docs still say Codex is not confirmed. No check can see that Codex did not run.)
- not verified: Mark the Claude Code loop of `onus run` as confirmed (checks 1 to 3 read the words of the three files; they cannot judge every way a writer could say "confirmed" or "not confirmed").

## Request

> Mark the Claude Code loop of `onus run` as confirmed, where the docs of daiyanze/Onus now say it is "not confirmed yet": `README.md`, `README.zh-CN.md` and `docs/reference.md`. The proof is the runtime trial of `docs/trial/README.md`, run on 2026-12-07 with Claude Code 2.1.323 and Onus 2742c50: run 1 gave `pass` after 1 start, run 2 gave `pass` after 0 starts, run 3 gave `pass after 2 starts` (start 2 was the continue), and the measure step found no Onus skill or hook in the runtime's context. Codex stays not confirmed: it did not run.

## Project tests: pass

`npm test`

## Passed

### 1-readme-en.mjs: pass

Before, at the lock (1):
```
not met: README.md: the Claude Code row still says "not confirmed"; no sentence of the Claude Code row says the loop of `onus run` is confirmed; a line outside the table still says the Claude Code loop is not confirmed or not run: "`onus run` is not confirmed yet on Claude Code or Codex"; a line outside the table still says the Claude Code loop is not confirmed or not run: "- The trial runs of `onus run` with Claude Code and Codex have not been run"; a line outside the table still says the Claude Code loop is not confirmed or not run: "and `onus run` has had no trial run"
```
Now (0):
```
ok: README.md marks the Claude Code loop of `onus run` as confirmed, and Codex stays not confirmed
```

### 2-readme-zh.mjs: pass

Before, at the lock (1):
```
not met: README.zh-CN.md: the Claude Code row still says "尚未确认"; no sentence of the Claude Code row says the loop of `onus run` is confirmed; a line outside the table still says the Claude Code loop is not confirmed or not run: "`onus run` 在 Claude Code 和 Codex 上都还没有得到确认"; a line outside the table still says the Claude Code loop is not confirmed or not run: "- `onus run` 在 Claude Code 和 Codex 上的试运行还没有做"; a line outside the table still says the Claude Code loop is not confirmed or not run: "`onus run` 也还没有试运行过"
```
Now (0):
```
ok: README.zh-CN.md marks the Claude Code loop of `onus run` as confirmed, and Codex stays not confirmed
```

### 3-reference.mjs: pass

Before, at the lock (1):
```
not met: docs/reference.md: the Probe cell of Claude Code says "not confirmed yet"
```
Now (0):
```
ok: docs/reference.md: the Probe of Claude Code says "confirmed by one [trial run](trial/README.md) (Claude Code 2.1.323, 2026-12-07)", and Codex says "not confirmed yet"
```

### 4-trial-cited.mjs: pass

Before, at the lock (1):
```
not met: README.md neither links to docs/trial/README.md nor names Claude Code 2.1.323; README.zh-CN.md neither links to docs/trial/README.md nor names Claude Code 2.1.323; docs/reference.md neither links to docs/trial/README.md nor names Claude Code 2.1.323
```
Now (0):
```
ok: each of README.md, README.zh-CN.md, docs/reference.md points the reader to the runtime trial (a link to docs/trial/README.md or Claude Code 2.1.323)
```
