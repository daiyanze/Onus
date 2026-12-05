# Evidence: w1-tokens

**pass** · 4 of 4 checks pass · head 054e2c0+changes · plan dd44158 · lock 2f81c5dd9b86
2026-12-05T15:39:18.287Z · onus 0.14.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not verified: `onus tokens` prints a `Lead` row when it has tokens. (Check 3 sees a Lead row when the lead has 1500 tokens and none with no writer subagent; a lead with 0 tokens is not tried.)
- not verified: U2: the token roles, with tests for a transcript with a writer subagent and for one with none. (Check 4 sees that a file under bench/test names writer.md, that token-audit.test.mjs names lead, and that it passes; it cannot see that a test asserts each case, and the tests with no writer subagent were there before.)
- not covered: Each new rule in a script has a test.
- not covered: `npm run check`, `npm test` and `npm run test:bench` pass. (Left to the test command of `onus lock`.)
- not covered: No new dependency.
- not covered: Each locked check of each earlier sprint must still pass.
- not covered: No change: `scripts/onus.mjs`.

## Request

> The token roles of sprint W1 (plan revision 9, point 7):
> 
> 7. Tokens: in `bench/lib/token-audit.mjs` a subagent whose first prompt
>    names `writer.md` has the role `writer`; test this rule before the
>    others. Only when a transcript has such a subagent is the main
>    session `lead`; else it stays `writer`, so old transcripts give the
>    same numbers. `onus tokens` prints a `Lead` row when it has tokens.
> 
> U2: the token roles, with tests for a transcript with a writer
> subagent and for one with none.
> 
> Each new rule in a script has a test. `npm run check`, `npm test` and
> `npm run test:bench` pass. No new dependency. Each locked check of each
> earlier sprint must still pass. No change: `scripts/onus.mjs`.

## Project tests: pass

`npm test`

## Passed

### 1-writer-subagent.mjs: pass

Before, at the lock (1):
```
not met: with a subagent whose first prompt names writer.md, wanted the roles lead 1500, writer 1000, checks 500; got writer 1500, checks 500, subagent-w1 1000
```
Now (0):
```
token-audit.mjs: a subagent whose first prompt names writer.md is writer (1000) and the main session is lead (1500); with no such subagent the main session stays writer and the whole audit is the same as before
```

### 2-writer-first.mjs: pass

Before, at the lock (1):
```
not met: a subagent whose first prompt names writer.md and says "acceptance checks": wanted writer 1000, checks 500 (the author alone), lead 1500; got writer 1500, checks 1500
```
Now (0):
```
token-audit.mjs: a subagent whose first prompt names writer.md and also says "acceptance checks" is writer (1000); checks holds the author alone (500)
```

### 3-lead-row.mjs: pass

Before, at the lock (1):
```
not met: with a writer subagent, wanted one table row whose first cell is Lead; got the rows Part, Writer, Author, Cross-examination, Gate, Rework (in the writer's tokens)
```
Now (0):
```
onus tokens: with a writer subagent it prints a Lead row (1500, the main session) and a Writer row (1000); with none it prints no Lead row and the same rows and numbers as before
```

### 4-tests.mjs: pass

Before, at the lock (1):
```
not met: no file under bench/test (test or transcript fixture) names writer.md: no test has a transcript with a writer subagent
```
Now (0):
```
bench/test names writer.md in 1 file(s), token-audit.test.mjs tests the role lead, and it passes
```
