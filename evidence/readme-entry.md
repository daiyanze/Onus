# Evidence: readme-entry

**pass** · 13 of 13 checks pass · head 7209b93 · plan 593ec85 · lock d00aaaad2aef
2026-12-07T02:39:00.719Z · onus 0.20.0 · node v22.23.5 · runtime unknown · model unknown

Levels, stated by the author (no script sees if a check drives the real thing): 1 surface, 0 test, 12 structure.

Size: 407 lines added, 323 removed, 3 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)

## No check proves these

- not verified: Make `README.md` and `README.zh-CN.md` the product entry for a developer who does not know Onus, and move the reference content to one new file, `docs/reference.md`. (Checks 1 to 12 see the parts of the three files; only a person can judge that the READMEs are an entry for a developer who does not know Onus.)
- not covered: The owner's brief asks for natural, complete sentences for this reader: the 25-word sentence limit of the earlier README sprint does not apply to the two READMEs. (No check of this sprint counts the words of a sentence; no check can judge that a sentence is natural.)
- not verified: In plain words it says what Onus is, what problem it solves and what the user gets. (Check 1 sees 30 words or more of prose, 40 Han characters in Chinese, with the word "evidence"; it cannot read what the prose says or that the words are plain.)
- not verified: `README.zh-CN.md` has the same sections in the same order, in Chinese. (Check 2 sees the same count of sections, a Han character in each heading, and the same parts at each place; it cannot read that a Chinese heading means the same.)
- not verified: No result is invented. (Check 3 sees that each quoted line is a line of the evidence file; it cannot read the prose around the quoted lines.)
- not verified: "Why Onus?" says how Onus differs from: a coding agent that judges its own work; an agent that writes its own tests; the autonomous modes of a runtime such as Claude Code; skill packs for tests and code review. (Check 4 is a text check with wide patterns, in README.md; it cannot read that each difference is true. In README.zh-CN.md it sees only the same count of paragraphs, list items and table rows.)
- not verified: It says that Onus works beside these and does not replace them. (Check 4 finds the words in README.md; it cannot read the sentence in Chinese.)
- not verified: It does not say that another tool cannot do the same. (Check 4 refuses a list of phrases; another wording of the same claim passes.)
- not verified: "How it works" has one Mermaid flowchart for the user: request, define acceptance checks, freeze them, implement, verify, deliver with evidence. (Check 6 reads the nodes and the arrows of the block, and saves its own drawing of them in `$ONUS_PICTURES`; it cannot see that GitHub draws the block with no error.)
- not verified: The READMEs state these limits where they make the claim: the acceptance checks and the work are both written by agents, and the agent that writes the checks is a subagent with no context from the one that implements; on the agent's machine a change to a frozen check is detected, not prevented; only the CI check as a required status stops a merge, and the repository owner sets it up one time; the Stop hook is optional; `onus run` is not confirmed yet on Claude Code or Codex; a pass means the frozen checks passed, not that the code is correct. (Check 7 is a text check with wide patterns, in README.md; it cannot see that each limit stands where the README makes the claim. It does not read the limits in README.zh-CN.md; check 12 sees there the same parts.)
- not verified: The READMEs do not call the check agent "independent" and do not say that the checks "cannot" be changed. (Check 7 refuses the word "independent", 独立, and a list of phrases for "cannot be changed"; another wording of the same claim passes.)
- not verified: "Evidence" gives a short summary with the numbers of `VALIDATION.md`, "The core now" (the count of evidence files and the count of locked checks that pass), and at least three things that part says are not verified or not run. (Check 8 finds the numbers, the links and, in README.md, three of the four things by a pattern; it cannot see that the summary is short, or that its other words are what VALIDATION.md shows.)
- not verified: "Supported agents" is a table with a status for each of Claude Code, Claude (Cowork), Codex and Pi: how to install, and what is confirmed and what is not. (Check 9 sees the rows, the cells and, in README.md, the status words; it cannot see that a way to install works, or that a status is true, but for "not confirmed" of Codex and Pi.)
- not verified: "Limitations" also says: the checks may not cover the whole request; the same model can write the checks and the code; Onus costs extra tokens. (Check 10 is a text check with wide patterns; it cannot read that each sentence says the limit.)
- not verified: `docs/reference.md` holds, with nothing lost from the README of the base branch: the commands table (each `onus` command and its flags), the features table, the workflows table, the setup of the CI check (the caller workflow YAML and the ruleset), the runtimes for `onus run` (the table and the command), the versions, the old method, and the sources. (Check 11 compares each table row, fenced block, code span, link and number of these sections of the base README; it does not compare the other words of a sentence.)
- not verified: `README.zh-CN.md` says the same as `README.md`: the same links, the same code blocks, the same numbers. (Check 12 compares the links, the fenced blocks, the code spans, the numbers of two digits or more, the tables and the list items; it cannot read that a Chinese sentence means the same.)
- not verified: When the fact of a retired check still holds (the setup, the commands, the runtime rows, the workflows), a check of this sprint proves the same fact in `docs/reference.md`. (Check 11 proves in docs/reference.md the facts of a1-status/1 to 4, a1-runtimes/1 to 3, n1-run/6, a5-readme/2 and 3, n2-gate/5 and the rows of readme-look/5 and 7; no check maps each retired line of acceptance/RETIRED.md to a fact.)
- not verified: After the work, each locked check of each earlier sprint that is not in `acceptance/RETIRED.md` still passes, and `npm test` and `npm run check` pass. (Check 13 runs the earlier locked checks that read a README, 31 at the lock, and `npm run check`. It does not run the other locked checks, about 9 minutes: they read no README, check 13 sees that no script, skill, hook or workflow differs from the base, and the CI step "Each locked check of each sprint still passes" runs each one. It does not run `npm test`: `onus verify` runs it and writes "Project tests" in the evidence.)

## Request

> Make `README.md` and `README.zh-CN.md` the product entry for a developer who does not know Onus, and move the reference content to one new file, `docs/reference.md`. Do not change a script, a skill, a hook or a workflow. The owner's brief asks for natural, complete sentences for this reader: the 25-word sentence limit of the earlier README sprint does not apply to the two READMEs.
> 
> 1. The top (before the first `##` heading) keeps the two lines "Proof of done for coding agents." and "The burden of proof is on the agent.", and a link to the other language. In plain words it says what Onus is, what problem it solves and what the user gets. It does not use the internal words Author, Writer, Lead, Sprint, Lock, Plan commit, Tamper or Gate.
> 2. `README.md` has these sections, in this order: "See it in action", "Why Onus?", "Quick start", "How it works", "What to use it for", "Evidence", "Supported agents", "Limitations", "Documentation". `README.zh-CN.md` has the same sections in the same order, in Chinese. `README.md` has 220 lines at most.
> 3. "See it in action" shows one real run of this repository, from the request to the evidence, and one run only: the request, at least one check with its output before the work and its output now, the result line, and at least two lines of what no check proves. Each quoted line is word for word in one evidence file under `evidence/`, and the section links to that file. No result is invented.
> 4. "Why Onus?" says how Onus differs from: a coding agent that judges its own work; an agent that writes its own tests; the autonomous modes of a runtime such as Claude Code; skill packs for tests and code review. It says that Onus works beside these and does not replace them. It does not say that another tool cannot do the same.
> 5. "Quick start" gives the two install commands for Claude Code, one `/onus "<request>"` line, and what the user gets: a pull request with an evidence file. It is 40 lines at most.
> 6. "How it works" has one Mermaid flowchart for the user: request, define acceptance checks, freeze them, implement, verify, deliver with evidence. A failed verify goes back to implement. A blocked run has its own end. The diagram has no internal role name (author, writer, lead), no `onus` command and no file path.
> 7. The READMEs state these limits where they make the claim: the acceptance checks and the work are both written by agents, and the agent that writes the checks is a subagent with no context from the one that implements; on the agent's machine a change to a frozen check is detected, not prevented; only the CI check as a required status stops a merge, and the repository owner sets it up one time; the Stop hook is optional; `onus run` is not confirmed yet on Claude Code or Codex; a pass means the frozen checks passed, not that the code is correct. The READMEs do not call the check agent "independent" and do not say that the checks "cannot" be changed.
> 8. "Evidence" gives a short summary with the numbers of `VALIDATION.md`, "The core now" (the count of evidence files and the count of locked checks that pass), and at least three things that part says are not verified or not run. It links to `VALIDATION.md` and `evidence/`.
> 9. "Supported agents" is a table with a status for each of Claude Code, Claude (Cowork), Codex and Pi: how to install, and what is confirmed and what is not.
> 10. "Limitations" also says: the checks may not cover the whole request; the same model can write the checks and the code; Onus costs extra tokens.
> 11. `docs/reference.md` holds, with nothing lost from the README of the base branch: the commands table (each `onus` command and its flags), the features table, the workflows table, the setup of the CI check (the caller workflow YAML and the ruleset), the runtimes for `onus run` (the table and the command), the versions, the old method, and the sources. Each README links to it from "Documentation". Each relative link and each `#anchor` in the two READMEs and in `docs/reference.md` leads to a file or a heading that exists.
> 12. `README.zh-CN.md` says the same as `README.md`: the same links, the same code blocks, the same numbers.
> 13. An earlier locked check that the new README makes fail is listed in `acceptance/RETIRED.md` with its reason, and no other check is listed. When the fact of a retired check still holds (the setup, the commands, the runtime rows, the workflows), a check of this sprint proves the same fact in `docs/reference.md`. After the work, each locked check of each earlier sprint that is not in `acceptance/RETIRED.md` still passes, and `npm test` and `npm run check` pass.

## Project tests: pass

`npm test`

## Passed

### 1-top.mjs: pass

Before, at the lock (1):
```
not met: README.md: the top uses the internal word locked; README.zh-CN.md: the top uses the internal word 锁定
```
Now (0):
```
ok: the top of each README keeps the two lines, links to the other language, says in prose what the user gets (evidence), and uses none of the internal words author, writer, lead, sprint, lock, plan commit, tamper, gate
```

### 10-limitations.mjs: pass

Before, at the lock (1):
```
not met: README.md has no section "Limitations", so there is no list of limits (its "## " headings: Quick start | How one request goes | Features | Commands | Workflows | Skills | Setup | Runtimes for `onus run` | What it does not do | The old method | Versions | Sources)
```
Now (0):
```
ok: "Limitations" of each README says that the checks may not cover the whole request, that the same model can write the checks and the code, and that Onus costs extra tokens
```

### 11-reference.mjs: pass

Before, at the lock (1):
```
not met: docs/reference.md is not there: the reference content is not moved
```
Now (0):
```
ok: docs/reference.md holds the reference content of the base README with nothing lost (25 table rows, 2 fenced blocks, 82 code spans, 6 links of 8 sections), the 11 commands, the 4 workflows, the setup of the CI check and the runtime rows ("not confirmed yet"); each README links to it from "Documentation"; each of the 60 links of the three files leads to a file or a heading that exists
```

### 12-same.mjs: pass

Before, at the lock (1):
```
not met: README.md has no section "See it in action", so the READMEs of the entry are not there to compare (its "## " headings: Quick start | How one request goes | Features | Commands | Workflows | Skills | Setup | Runtimes for `onus run` | What it does not do | The old method | Versions | Sources)
```
Now (0):
```
ok: README.zh-CN.md has, part by part (the top and 9 sections), the same links, the same fenced blocks, the same tables and list items as README.md, each of its 21 code spans and the same numbers (0.17.0, 07, 12, 2026, 22, 26, 262, 306, 43, 50), in Chinese
```

### 13-earlier-checks.mjs: pass

Before, at the lock (1):
```
not met: the new README is not there (docs/reference.md is missing): no earlier locked check is made to fail yet, and acceptance/RETIRED.md has no line for this request
```
Now (0):
```
ok: of the 31 earlier locked checks that read a README, 23 fail with the new README and each is on acceptance/RETIRED.md with its reason (23 new lines, no other); the other 8 pass; no script, skill, hook or workflow differs from the base; npm run check passes
```

### 2-sections.mjs: pass

Before, at the lock (1):
```
not met: README.md has no section "See it in action", "Why Onus?", "How it works", "What to use it for", "Evidence", "Supported agents", "Limitations", "Documentation" (its "## " headings: Quick start | How one request goes | Features | Commands | Workflows | Skills | Setup | Runtimes for `onus run` | What it does not do | The old method | Versions | Sources); README.zh-CN.md: the heading "Skill" is not in Chinese
```
Now (0):
```
ok: README.md has the 9 sections in order (See it in action, Why Onus?, Quick start, How it works, What to use it for, Evidence, Supported agents, Limitations, Documentation) in 164 lines (220 at most); README.zh-CN.md has the same 9 sections in Chinese, each with the same parts at the same place
```

### 3-in-action.mjs: pass

Before, at the lock (1):
```
not met: README.md has no section "See it in action", so there is no run to see (its "## " headings: Quick start | How one request goes | Features | Commands | Workflows | Skills | Setup | Runtimes for `onus run` | What it does not do | The old method | Versions | Sources)
```
Now (0):
```
ok: "See it in action" of each README shows one real run: it links to one evidence file, each quoted line is word for word in it, with the request, a check before and now, the result line and two lines or more that no check proves: README.md (evidence/g3-size.md: 11 quoted lines, check 1-size-line.mjs); README.zh-CN.md (evidence/g3-size.md: 11 quoted lines, check 1-size-line.mjs)
```

### 4-why.mjs: pass

Before, at the lock (1):
```
not met: README.md has no section "Why Onus?", so there is no comparison (its "## " headings: Quick start | How one request goes | Features | Commands | Workflows | Skills | Setup | Runtimes for `onus run` | What it does not do | The old method | Versions | Sources)
```
Now (0):
```
ok: "Why Onus?" has a part on each of a coding agent that judges its own work; an agent that writes its own tests; the autonomous modes of a runtime such as Claude Code; skill packs for tests and code review; it says that Onus works beside these and does not replace them; no claim that another tool cannot do the same (8 units in each README)
```

### 5-quick-start.mjs: pass

Before, at the lock (1):
```
not met: README.md has no section "See it in action", so the quick start is not that of the entry (its "## " headings: Quick start | How one request goes | Features | Commands | Workflows | Skills | Setup | Runtimes for `onus run` | What it does not do | The old method | Versions | Sources)
```
Now (0):
```
ok: "Quick start" of each README gives the two install commands for Claude Code, one /onus "<request>" line and what the user gets (a pull request with an evidence file), in 40 lines at most: README.md 18 lines, README.zh-CN.md 18 lines
```

### 6-how.mjs: pass

Before, at the lock (1):
```
not met: README.md has no section "How it works", so there is no diagram for the user (its "## " headings: Quick start | How one request goes | Features | Commands | Workflows | Skills | Setup | Runtimes for `onus run` | What it does not do | The old method | Versions | Sources)
```
Now (0):
```
ok: "How it works" of each README has one Mermaid flowchart: Your request → Define acceptance checks → Freeze the checks → Implement → Verify → Deliver with evidence; a failed verify goes back to implement; a blocked run has its own end; no role name, no onus command, no file path (7 nodes, 7 arrows in each)
```
![README.md-how-it-works.svg](readme-entry/6-how.mjs/README.md-how-it-works.svg)
![README.zh-CN.md-how-it-works.svg](readme-entry/6-how.mjs/README.zh-CN.md-how-it-works.svg)

### 7-limits.mjs: pass

Before, at the lock (1):
```
not met: README.md does not state the limit: on the agent's machine a change to a frozen check is detected, not prevented; README.md does not state the limit: `onus run` is not confirmed yet on Claude Code or Codex; README.md does not state the limit: a pass means that the frozen checks passed, not that the code is correct; README.md uses the word "independent"; README.zh-CN.md uses the word "独立"
```
Now (0):
```
ok: README.md states each limit (the acceptance checks and the work are both written by agents; the agent that writes the checks is a subagent with no context from the one that implements; on the agent's machine a change to a frozen check is detected, not prevented; only the CI check as a required status stops a merge; the repository owner sets it up one time; the Stop hook is optional; `onus run` is not confirmed yet on Claude Code or Codex; a pass means that the frozen checks passed, not that the code is correct); neither README says "independent" or that the checks cannot be changed
```

### 8-evidence.mjs: pass

Before, at the lock (1):
```
not met: README.md has no section "Evidence", so there is no summary of the evidence (its "## " headings: Quick start | How one request goes | Features | Commands | Workflows | Skills | Setup | Runtimes for `onus run` | What it does not do | The old method | Versions | Sources)
```
Now (0):
```
ok: "Evidence" of each README gives the numbers of VALIDATION.md (50 evidence files, 306 of 306 locked checks pass) and links to VALIDATION.md and evidence/; README.md names 4 things that are not verified or not run: the trial runs of onus run, the first night (false done), the CI check in CI, another repository, model or runtime
```

### 9-agents.mjs: pass

Before, at the lock (1):
```
not met: README.md has no section "Supported agents", so there is no table of agents (its "## " headings: Quick start | How one request goes | Features | Commands | Workflows | Skills | Setup | Runtimes for `onus run` | What it does not do | The old method | Versions | Sources)
```
Now (0):
```
ok: "Supported agents" of each README is a table with a row for Claude Code, Claude (Cowork), Codex and Pi, each with how to install and a status; README.md says what is not confirmed for Codex and Pi: README.md (3 columns), README.zh-CN.md (3 columns)
```
