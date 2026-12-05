# Evidence: plan-r8

**pass** · 11 of 11 checks pass · head 661b934 · plan f346f72 · lock ddb1b3fa2125
2026-12-05T04:20:30.524Z · onus 0.10.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Repository: daiyanze/Onus, branch from `main`. (No check reads the branch or its start point; the gate's base check holds it.)
- not covered: open one PR to `main`. Do not merge. (A check has no network; it cannot see the PR or its state.)
- not covered: Follow `AGENTS.md` and the document rules of the repository (Simplified Technical English). (No check reads the style of the text.)
- not covered: Read that folder first: `SKILL.md`, and the playbooks `bug-fix`, `refactoring`, `investigation`, `perf-issue`, `prototype`, and the skill `figure-it-out`. (No check can see what the writer read.)
- not covered: Report in Chinese, 5 lines at most: the PR link, and each choice you made that this prompt left open. (The report is in the chat, not in the repository.)
- not verified: Change no skill and no script in this PR. (Check 1 compares skills/ and scripts/ with the base 92bf6a4, in the working tree; it cannot see the PR itself.)
- not verified: Each part of items 1 to 9 is said in the plan. (Checks 2 to 11 read the plan text for the request's own terms in the right section; they cannot judge that a sentence means what the request means, or that the plan holds no contradiction, for example the "four parts" of a workflow file in the section "Workflows" after `Reply` is added.)
- not verified: For each approach, the `Proof` part is new work: pstack states no proof. Take only the order of the steps from pstack. Copy no text. (Check 8 finds runs of 8 words from the seven pstack files the request names, by hash; it cannot see a close paraphrase, or that the order of the steps follows pstack.)
- not verified: each small enough to test from a phone. (Check 9 sees that the section speaks of a phone; it cannot judge the size of a sprint.)
- not verified: No new dependency. No new skill. (Check 1 compares package.json dependencies and skills/ with the base for this PR; check 11 reads that the plan states the limits for the later sprints, which no check can hold now.)

## Request

> Repository: daiyanze/Onus, branch from `main`. Write revision 8 of
> `docs/plans/assurance-layer.md` and open one PR to `main`. Do not merge.
> Change no skill and no script in this PR. Follow `AGENTS.md` and the
> document rules of the repository (Simplified Technical English).
> 
> Reason for the revision: a comparison with pstack's playbooks
> (`cursor/plugins` at `a0ddd1a`, folder `pstack/skills/poteto-mode/`)
> found five gaps. Read that folder first: `SKILL.md`, and the playbooks
> `bug-fix`, `refactoring`, `investigation`, `perf-issue`, `prototype`,
> and the skill `figure-it-out`.
> 
> Write into the section "Approaches" and the table "Not in the core",
> and add "Revision 8 (owner, chat, 2026-12-05)":
> 
> 1. Entry (gap 1). Addition 9 is built first, as it is written now.
> 2. Compose (gap 4). An approach file gets an optional line
>    `Uses: <name>, <name>`, 2 names at most. The author also gets the
>    `Proof` part of each named approach. The writer opens only the one
>    approach. The file check refuses a name that is not in the index,
>    and a `Uses` chain of more than one level.
> 3. Reply (gap 5). A workflow gets a fifth part, `Reply`: the lines of
>    the final report in the chat, 6 lines at most, the result first.
>    `Note` stays for the PR body. The 40-line limit stays.
> 4. Depth (gap 3). Three approaches: `root-cause` (reproduce on the real
>    surface, cut the cause in half with runtime evidence, the failing
>    check lands before the fix), `refactor` (behaviour does not change:
>    the checks pass at the plan commit and at the head), `investigate`
>    (the result is a finding with its evidence, no code change).
> 5. Cover (gap 2). Two approaches: `perf` (say what limits the number
>    before the measure; the check compares against a recorded baseline)
>    and `prototype` (2 or 3 small versions, one kept, the others
>    deleted). One fallback, `no-fit`: when no workflow fits, the writer
>    makes `.onus/workflows/<name>.md` from `TEMPLATE.md`, `onus workflow`
>    must accept it, and the plan commit holds it.
> 6. Not taken, each with its reason: the PR, merge, babysit, session and
>    worktree playbooks (the script and the sprint flow hold them);
>    forensics, eval, hillclimb, visual parity (no real use yet).
> 7. For each approach, the `Proof` part is new work: pstack states no
>    proof. Take only the order of the steps from pstack. Copy no text.
> 8. Sprints P1 to P4 in the section "Sprints and issues", each small
>    enough to test from a phone:
>    P1 entry · P2 `Uses` and `Reply` · P3 depth · P4 cover.
> 9. Limits: `scripts/onus.mjs` stays at 360 lines; new code goes to
>    `scripts/onus-more.mjs`. No new dependency. No new skill.
> 
> Report in Chinese, 5 lines at most: the PR link, and each choice you
> made that this prompt left open.

## Project tests: pass

`npm test`

## Passed

### 1-revision-8.mjs: pass

Before, at the lock (1):
```
not met: the plan has no heading "## Revision 8 (owner, chat, 2026-12-05)"
```
Now (0):
```
ok: revision 8 is in the plan with 8 rows and names a0ddd1a; no skill or script changed, scripts/onus.mjs has 360 lines, no new dependency (root /home/user/Onus)
```

### 10-not-in-core-rows.mjs: pass

Before, at the lock (1):
```
not met: no row names `Uses` in its "Addition" cell | no row names `Reply` in its "Addition" cell | no row names `root-cause` in its "Addition" cell | no row names `refactor` in its "Addition" cell | no row names `investigate` in its "Addition" cell | no row names `perf` in its "Addition" cell | no row names `prototype` in its "Addition" cell | no row names `no-fit` in its "Addition" cell
```
Now (0):
```
ok: the table "Not in the core" names `Uses`, `Reply`, `root-cause`, `refactor`, `investigate`, `perf`, `prototype`, `no-fit`, each with a reason to add
```

### 11-limits-stated.mjs: pass

Before, at the lock (1):
```
not met: the lines added to the plan do not state: 360 lines for scripts/onus.mjs; new code in onus-more.mjs; no new dependency; no new skill
```
Now (0):
```
ok: the plan states the limits: onus.mjs at 360 lines, new code in onus-more.mjs, no new dependency, no new skill
```

### 2-entry-first.mjs: pass

Before, at the lock (1):
```
not met: addition 9 is row 9 of the table and its row does not say that it is built first
```
Now (0):
```
ok: addition 9 keeps its text and is built first (its row says so)
```

### 3-uses.mjs: pass

Before, at the lock (1):
```
not met: the section "Approaches" has no paragraph with the line `Uses: ...`
```
Now (0):
```
ok: the section "Approaches" defines the optional `Uses:` line: 2 names at most, the author gets each Proof, the writer opens one, the check refuses a name not in the index and a second level
```

### 4-reply.mjs: pass

Before, at the lock (1):
```
not met: no paragraph in "Workflows" or "Approaches" defines the part `Reply` with its limit of 6 lines
```
Now (0):
```
ok: the plan defines `Reply` as the fifth part of a workflow: 6 lines at most, result first, `Note` for the PR, 40 lines kept
```

### 5-depth.mjs: pass

Before, at the lock (1):
```
not met: `root-cause` is not defined (no bold, heading or table line starts it) | `refactor` is not defined (no bold, heading or table line starts it) | `investigate` is not defined (no bold, heading or table line starts it)
```
Now (0):
```
ok: depth: `root-cause`, `refactor`, `investigate` are defined in "Approaches", each with its Proof
```

### 6-cover.mjs: pass

Before, at the lock (1):
```
not met: `perf` is not defined (no bold, heading or table line starts it) | `prototype` is not defined (no bold, heading or table line starts it) | `no-fit` is not defined (no bold, heading or table line starts it)
```
Now (0):
```
ok: cover: `perf`, `prototype`, `no-fit` are defined in "Approaches", each with its Proof
```

### 7-not-taken.mjs: pass

Before, at the lock (1):
```
not met: no paragraph names the babysit playbook as not taken | no paragraph names hillclimb as not taken
```
Now (0):
```
ok: "Approaches" lists the playbooks not taken (PR, merge, babysit, session, worktree; forensics, eval, hillclimb, visual parity), each group with its reason
```

### 8-own-proof-no-copy.mjs: pass

Before, at the lock (1):
```
not met: `root-cause` is not defined | `refactor` is not defined | `investigate` is not defined | `perf` is not defined | `prototype` is not defined
```
Now (0):
```
ok: the five new approaches each have Steps, a Proof and a pstack source; the 1452 added words hold no run of 8 words from pstack
```

### 9-sprints.mjs: pass

Before, at the lock (1):
```
not met: no line starts with P1 | no line starts with P2 | no line starts with P3 | no line starts with P4 | the section does not say how each sprint is tested from a phone
```
Now (0):
```
ok: "Sprints and issues" has P1 (entry), P2 (`Uses`, `Reply`), P3 (depth), P4 (cover), and says how each is tested from a phone
```
