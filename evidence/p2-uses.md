# Evidence: p2-uses

**pass** · 4 of 4 checks pass · head 532cdc8 · plan b893e23 · lock 462ab0165004
2026-12-05T08:36:00.130Z · onus 0.11.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not verified: An approach file can have one optional line, `Uses: <name>, <name>`, with 2 names at most. (Check 1 sees 0, 1, 2 and 3 names; no check gives a file two `Uses` lines, because the request does not say that `onus workflow` refuses it.)
- not verified: The author gets the `Proof` part of the approach and of each name in `Uses`. (Check 2 reads the words of `skills/onus/SKILL.md`; it cannot see what a writer gives the author in a real run.)
- not verified: The writer opens only the one approach and copies only its `Steps`. (Check 2 reads the words of `skills/onus/SKILL.md`; it cannot see which files a writer opens in a real run.)
- not verified: `skills/onus/SKILL.md` says so. (Check 2 finds one sentence with `Uses` and `Proof` and one with `Steps` and "only" or "not"; it cannot judge that a reader takes the right meaning from them.)
- not verified: `onus workflow <file>` refuses an approach file with a `Uses` name that is not in the index (`.onus/approaches/INDEX.md` of the project, then the shipped `skills/onus/approaches/INDEX.md`), with more than 2 names, or with a named approach that has a `Uses` line of its own (one level at most). (Checks 1 and 3 prove each refusal with approaches of a project; no check has a shipped approach with a `Uses` line of its own, because a check writes no file in `skills/`.)
- not verified: Each new rule in a script has a test. (Check 4 sees a test file with a `Uses:` line and more passing tests than before; it cannot see that each new rule has its own test.)
- not verified: `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`. (Check 4 counts the lines and sees that `Uses` is named in `onus-more.mjs` and not in `onus.mjs`; it cannot see that no other new code went elsewhere.)
- not verified: No new skill, no new dependency. (Check 4 compares the skill folders, the `SKILL.md` files and the `package.json` dependency lists with what was there before the work; it does not look at imports.)

## Request

> Sprint P2, part 1: compose (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Compose").
> 
> - An approach file can have one optional line, `Uses: <name>, <name>`, with 2 names at most.
> - The author gets the `Proof` part of the approach and of each name in `Uses`. The writer opens only the one approach and copies only its `Steps`. `skills/onus/SKILL.md` says so.
> - `onus workflow <file>` refuses an approach file with a `Uses` name that is not in the index (`.onus/approaches/INDEX.md` of the project, then the shipped `skills/onus/approaches/INDEX.md`), with more than 2 names, or with a named approach that has a `Uses` line of its own (one level at most).
> 
> Rules for this work:
> - Each new rule in a script has a test. `npm run check` passes.
> - `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`.
> - No new skill, no new dependency.

## Project tests: pass

`npm test`

## Passed

### 1-uses-line.mjs: pass

Before, at the lock (1):
```
not met: an approach with `Uses: alpha, bravo, charlie`, three names in the index: wanted an exit that is not 0 from `onus workflow .onus/approaches/three.md`, got exit 0 and "approach: ok, .onus/approaches/three.md"
```
Now (0):
```
onus workflow passes an approach with no Uses line, with 1 name and with 2 names (exit 0), and refuses one with 3 names that are all in the index, with output that names the limit
```

### 2-skill-says.mjs: pass

Before, at the lock (1):
```
not met: skills/onus/SKILL.md does not name `Uses`
```
Now (0):
```
skills/onus/SKILL.md says what the author gets ("Give it only the request word for word, the repository path, the name <sprint>, "The autho...") and what the writer copies ("A line fits: open that one file; copy only its Steps into the task list....")
```

### 3-refuses.mjs: pass

Before, at the lock (1):
```
not met: `Uses: ghost`, a name in no index: wanted an exit that is not 0 from `onus workflow .onus/approaches/unknown.md`, got exit 0 and "approach: ok, .onus/approaches/unknown.md"
```
Now (0):
```
onus workflow passes a Uses name of the project's index, of the shipped index, and both (exit 0), and refuses, with output that holds the name, a name in no index (alone, second of two, with a file but no index line, and in a project with no index) and a named approach with a Uses line of its own
```

### 4-rules-and-limits.mjs: pass

Before, at the lock (1):
```
not met: no scripts/*.test.mjs builds an approach with a `Uses:` line, so the new rules have no test
```
Now (0):
```
scripts/onus-more.test.mjs tests a `Uses:` line, npm test passes with 57 tests (52 before), npm run check passes, scripts/onus.mjs has 360 lines (360 at most) and the Uses code is in onus-more.mjs, the skills are still onus, petition, spec, and package.json has no new dependency
```
