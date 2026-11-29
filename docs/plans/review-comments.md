# Plan: review comments a writer can act on in one read

Status: **built as wording**, 2026-11-29. Direction agreed by the owner in
chat (2026-11-28). Follows `review-gates.md` (what blocks); this plan
settles how the review is written. Agents posted long essays into PR
comments and buried the change the writer had to make.

## Sources

- Conventional Comments (conventionalcomments.org): a label, then one
  subject line; `non-blocking`.
- Google eng-practices, "How to write code review comments": label the
  severity; `Nit:`.
- BLUF (Army Regulation 25-50): the bottom line first, and what the reader
  must do.
- Anthropic `code-review` plugin: post only what passes the filter.
- CodeRabbit `quiet` profile: major findings in view, the rest folded.
  Tone instructions change wording, not volume.
- Sun et al., arXiv 2508.18771 (22,000+ AI review comments, 178
  repositories): concise comments with code snippets lead to changes more
  often.
- cubic: the agent's reasoning is kept as a log, apart from the finding.
- Greptile: address rate (comments fixed before merge) as the metric.

Not taken:

- Inline comments, one per line of code. `docket` logs one comment ID per
  review, and `VALIDATION.md` and the exhibit plan read the header,
  `**Verdict:**` and `AC<k>` lines of that one comment. The review stays one
  comment; its lines get shorter.
- GitHub `suggestion` blocks: they only work in inline review comments. A
  plain fenced block with the replacement takes their place.
- A cap on notes. A confirmed note is kept; each is one line instead.
- Prompt wording, few-shot pairs, model self-scores (Greptile: they cut
  critical findings or were near random).

## Changes

| # | Change | Where |
| --- | --- | --- |
| 1 | Verdict line carries the counts: `<n> blocking, <m> notes` | `cross-examine` 7 |
| 2 | Blocking issue: `blocking(<class>)`, three lines (what is wrong, Proof, Change) | `cross-examine` 7 |
| 3 | A few-line fix is given as the replacement in a fenced block | `cross-examine` 7 |
| 4 | Note: one line, `note` or `nit` | `cross-examine` 7 |
| 5 | Empty section: one line, `none` | `cross-examine` 7 |
| 6 | Owner-facing lines stay in view (protected paths, defaults reserved); the audit trail folds into `<details>` "Review record" | `cross-examine` 7 |
| 7 | No PR summary, praise or account of how a finding was found; proof output over one line goes in the record, at most 5 lines | `cross-examine` 7 |
| 8 | Self-check before posting: delete each sentence that would not change what the writer does | `cross-examine` 7 |
| 9 | Re-review: earlier blocking items stay in the Acceptance criteria block (one line each); the Blocking issues block holds only new ones | `cross-examine` 8 |
| 10 | Writer's reply: one comment, one line per blocking item | `development.md` 6 |
| 11 | "Output" points the Review row at `cross-examine` 7, outside its Budget | `development.md` "Output" |
| 12 | The review template in both READMEs | `README.md`, `README.zh-CN.md` |
| 13 | Step 1 goes on when the writer replied that a blocking item was fixed in the description only (found on PR #84); the reply line `Fixed in the description: <item>` | `cross-examine` 1; `development.md` 6 |

## Still owed

- Address rate as a method note signal: how many comments led to a
  commit. Needs a way to count it first.
- A check script for the shape (three-line blocking items, one-line
  notes), under `skills/charter/templates/scripts/` (protected): its own PR.
- A trial on `daiyanze/onus-test`: comment length and address rate before
  and after, with no blocking issue missed.
