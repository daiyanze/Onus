# Evidence: readme-look

**pass** · 8 of 8 checks pass · head e21775f · plan b3b4634 · lock 1ba3db7a15a3
2026-12-06T23:39:04.458Z · onus 0.20.0 · node v22.23.5 · runtime unknown · model unknown

Levels, stated by the author (no script sees if a check drives the real thing): 0 surface, 0 test, 8 structure.
Each check is a structure check: no check drives the real surface or runs a behaviour test.

Size: 223 lines added, 173 removed, 2 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: Make the README of Onus look like the README of a popular open-source repository, in `README.md` and in `README.zh-CN.md`. (Checks 1 to 8 see the parts; only a person can judge the look. Check 1 saves a picture of each top in `$ONUS_PICTURES` when markdown-it and wkhtmltoimage are there.)
- not verified: Next, in at most 6 lines: the problem (an agent says "done" when it is not) and the answer (a script runs locked checks and writes the evidence). (Check 2 counts the lines and finds the words "done", "check", "evidence"; it cannot read that they state the problem and the answer.)
- not verified: A quick start that a reader can copy in 30 seconds: install the plugin, run `/onus "<request>"`, read the evidence. (Check 3 takes 45 lines at most as the limit; it cannot time a reader.)
- not verified: 4. A picture of how one request goes (a Mermaid diagram): author → `onus lock` → plan commit → writer → `onus verify` → evidence → PR. (Check 4 reads the block's nodes and arrows; it cannot see that GitHub draws it with no error.)
- not verified: The facts stay true: each claim is one that a file of this repository or an evidence file shows; (Check 7 proves the `onus verify` example against its evidence file, each link to a file, each `onus <command>` and each `npm run <script>`; it cannot read the other claims.)
- not verified: Breaker Delta is named only as the past of the method, with no new link; (Check 7 finds the name only in the section on the old method, and no link; it cannot read that the sentence speaks of the past.)
- not verified: no hidden test content. (Check 7 finds no HTML comment, hidden element, comment link definition or zero-width character; it cannot see visible text written only to satisfy a check.)
- not verified: `README.zh-CN.md` says the same as `README.md`, in Chinese. (Check 8 compares the parts, the links, the commands and the verify output; it cannot see that the sentences say the same.)
- not verified: Both stay in plain, short sentences. (Check 8 limits a sentence to 25 words, or 50 Han characters; it cannot judge that a sentence is plain.)

## Request

> Make the README of Onus look like the README of a popular open-source repository, in `README.md` and in `README.zh-CN.md`.
> 
> 1. The top is centered: the name, a one-line tagline, and real badges only: the CI status of `.github/workflows/check.yml`, the version from `package.json`, and the runtimes Onus supports. No badge for a thing that is not there (Onus has no LICENSE file, no npm package and no star count to show).
> 2. Next, in at most 6 lines: the problem (an agent says "done" when it is not) and the answer (a script runs locked checks and writes the evidence).
> 3. A quick start that a reader can copy in 30 seconds: install the plugin, run `/onus "<request>"`, read the evidence. It shows a short example of real `onus verify` output.
> 4. A picture of how one request goes (a Mermaid diagram): author → `onus lock` → plan commit → writer → `onus verify` → evidence → PR.
> 5. A short table of features, each with the command that gives it: `lock`, `verify`, `run`, `ci`, `probe`, `status`, `examine`, the levels.
> 6. The long reference parts (each command, workflows, skills, setup, runtimes, what it does not do, the old method, versions, sources) stay, lower down, with a table of contents at the top.
> 7. The facts stay true: each claim is one that a file of this repository or an evidence file shows; the rows of `onus run` stay "not confirmed yet"; Breaker Delta is named only as the past of the method, with no new link; no hidden test content.
> 8. `README.md` stays at 220 lines at most. `README.zh-CN.md` says the same as `README.md`, in Chinese. Both stay in plain, short sentences.

## Project tests: pass

`npm test`

## Passed

### 1-top.mjs: pass

Before, at the lock (1):
```
not met: README.md: the page does not start with a centered element (first line: "# Onus"); README.zh-CN.md: the page does not start with a centered element (first line: "# Onus")
```
Now (0):
```
ok: each README starts centered with the name, a tagline and real badges only (CI of check.yml, version 0.20.0, Claude Code, Codex, Pi): README.md (5 badges), README.zh-CN.md (5 badges)
```
![README.md-top.png](readme-look/1-top.mjs/README.md-top.png)
![README.zh-CN.md-top.png](readme-look/1-top.mjs/README.zh-CN.md-top.png)

### 2-pitch.mjs: pass

Before, at the lock (1):
```
not met: README.md: no centered top, so no pitch after it; README.zh-CN.md: no centered top, so no pitch after it
```
Now (0):
```
ok: after the centered top, each README has a pitch of 6 lines at most with the problem ("done") and the answer (checks, evidence): README.md 4 lines, README.zh-CN.md 4 lines
```

### 3-quickstart.mjs: pass

Before, at the lock (1):
```
not met: README.md: the quick start has no fenced block with the result line of `onus verify` ("verify: <result>, <n> of <m> checks pass. Evidence: evidence/<sprint>.md"); README.zh-CN.md: the quick start has no fenced block with the result line of `onus verify` ("verify: <result>, <n> of <m> checks pass. Evidence: evidence/<sprint>.md")
```
Now (0):
```
ok: each README has a quick start of 45 lines at most: the install, /onus <request>, the evidence, and onus verify output in the form the script prints: README.md (37 lines), README.zh-CN.md (33 lines)
```

### 4-flow.mjs: pass

Before, at the lock (1):
```
not met: README.md: no mermaid block; README.zh-CN.md: no mermaid block
```
Now (0):
```
ok: each README has a mermaid diagram that goes author → onus lock → plan commit → writer → onus verify → evidence → PR: README.md, README.zh-CN.md
```

### 5-features.mjs: pass

Before, at the lock (1):
```
not met: README.md: no short table of features; the nearest (line 78): no row names `onus status`, `onus examine`; no row for the levels with its command; README.zh-CN.md: no short table of features; the nearest (line 13): no row names `onus probe`, `onus status`, `onus examine`; no row for the levels with its command; 1 row with no `onus <command>`
```
Now (0):
```
ok: each README has a table of features of 10 rows at most, each row with its command, naming onus lock, onus verify, onus run, onus ci, onus probe, onus status, onus examine and the levels: README.md (line 86, 8 rows), README.zh-CN.md (line 80, 8 rows)
```

### 6-contents.mjs: pass

Before, at the lock (1):
```
not met: README.md: no table of contents at the top (in-page links before the first "## " heading, or a first section named Contents / 目录); README.zh-CN.md: no table of contents at the top (in-page links before the first "## " heading, or a first section named Contents / 目录)
```
Now (0):
```
ok: each README keeps its reference parts lower down, with a table of contents at the top whose links go to headings: README.md (15 links in the contents, 9 reference parts), README.zh-CN.md (15 links in the contents, 9 reference parts)
```

### 7-facts.mjs: pass

Before, at the lock (1):
```
not met: README.md: no example of `onus verify` output ("verify: <result>, <n> of <m> checks pass. Evidence: evidence/<sprint>.md") in a fenced block; README.zh-CN.md: no example of `onus verify` output ("verify: <result>, <n> of <m> checks pass. Evidence: evidence/<sprint>.md") in a fenced block
```
Now (0):
```
ok: the facts a file can show stay true in each README: the onus verify example matches its evidence file, the onus run rows stay not confirmed, Breaker Delta only in the old method with no new link, nothing hidden, each file link, command and npm script is real: README.md (1 verify example), README.zh-CN.md (1 verify example)
```

### 8-same-short.mjs: pass

Before, at the lock (1):
```
not met: not both files start with a centered top (README.md: no, README.zh-CN.md: no); not both files have a mermaid diagram; the tables (body rows) differ: README.md "4,9,4,2", README.zh-CN.md "4,8,4,2"; the `onus <command>` names differ: README.md "ci lock note probe run spec tokens verify workflow", README.zh-CN.md "ci lock note run spec tokens verify workflow"; README.md has 1 sentence of more than 25 words: line 80 "each must fail now, by itself, with an exit code (a timeout, a signal,..."
```
Now (0):
```
ok: README.md has 220 lines (220 at most); README.zh-CN.md is in Chinese (110 lines) and has the same parts (a centered top, the badges, the mermaid diagram, 12 "## " headings, the tables, the blocks, the links, the commands, the verify output); the sentences stay short (25 words, 50 Han characters at most)
```
