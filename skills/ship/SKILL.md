---
name: ship
description: Take one Onus sprint from a passing `onus verify` to a merged PR and a short report; use it when `onus verify <sprint>` passes, or when a person asks to ship a sprint.
---

# Ship: from a passing verify to a merged PR

A sprint is not delivered when the checks pass: it is delivered when its PR is merged and the
person can read the result in 30 seconds. `onus` is the command of the onus skill. The PR goes
through the gate (`onus ci`), and GitHub merges only what the ruleset lets through.

## 1. Start

Start only when `onus verify <sprint>` passes (exit 0). Else go back to the work (step 6 of the
onus skill). Exit 3 (blocked or capped): open no PR; stop and report with the blocked form.
For an independent review, the person can run `/interrogate` before the PR; ship does not run it.

## 2. The report

1. Run `onus report <sprint>` and write it to a file outside the repository. It prints a draft:
   the facts, what each check proves and what no check proves are filled; you fill only the
   slots. It takes the result of the last passing `onus verify`: run no verify for it.
2. Fill only the slots. Do not add, move or remove a section, and do not change a fact line.
3. Run `onus report <sprint> --check <file>` until it exits 0, with `--body > <body>`; correct
   the file between runs. Limits: one line for each slot, at most 120 characters (80 with CJK),
   at most 3 items in a list (each item counts alone), at most 15 lines that you write, no praise words.

How to write a slot:
- Write only results that a person can see, not the process ("`--json` prints one object", not
  "I read the parser and then added a flag").
- Use no praise words ("successfully", "fully", "robust", "clean").
- Do not repeat the numbers or the lines that the script gives (what each check proves).
- One sentence for each slot, the shortest that is true.

## 3. The PR

Push the branch `onus/<sprint>`. The base is `sprint/<epic>` when the sprint is in a plan file
`.onus/<epic>.md` (the `split` skill made it); else the base branch. The PR body is the checked
report with the full `onus verify` report under it in a `<details>` block:
`onus report <sprint> --check <file> --body > <body>`.

## 4. CI

With CI, wait for the events of the PR (its checks): subscribe to its activity and end the turn. Do
no polling loop in a turn (no `sleep`, no `gh pr checks --watch`). With no CI or no required
status, green is your own `onus verify <sprint>` pass and the project tests pass; then say in the
PR that no CI ran. When a status is red:

1. Read the failed job. Change only the work, never a check, the lock or a test.
2. Run `onus verify <sprint>` again until it passes, then push.

At most 3 rounds of CI fixes for one PR. After the third red round, stop and report with the
blocked form of the report (`Stuck at`, `Missing`, `Tried`, `Needs you`), and write
`acceptance/<sprint>/BLOCKED.md`.

## 5. Merge

Merge the PR when each required status is green and the PR has no conflict. This applies to a
PR to `sprint/<epic>` and to the base branch too, because the person agreed to merge when
green. Do not merge when the person said to wait: then leave the PR open and say so. Use a
merge commit (`gh pr merge --merge`, `merge_method=merge`), unless the repository allows only
another method. Never merge with a red or missing required status. Never bypass a ruleset (no
admin merge, no `--admin`). A conflict: merge the base into the branch, run
`onus verify <sprint>`, push, and wait again.

## 6. After the merge

1. Set the sprint's status to `merged` in `.onus/<epic>.md`, on `sprint/<epic>` (when there is
   a plan file). Commit and push it.
2. Post the one-line result:
   `<sprint>: <result>, <passed>/<total> checks, <runs> runs, <minutes> min, PR #<n>`.

## 7. The epic

When each sprint of the plan file is merged into `sprint/<epic>`, open one PR from
`sprint/<epic>` to the base. Its body is one table and at most 3 lines of what the person must
do (or "Nothing"):

```markdown
| sprint | result | PR | one sentence |
| --- | --- | --- | --- |
| json-flag | pass | #12 | `--json` prints one object for each row. |
```

Then wait for CI and merge it by step 5. Post its one-line result.
