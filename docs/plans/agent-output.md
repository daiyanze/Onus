# Plan: agent output a CLI user can read once and act on

Status: **built** (development.md "Output", the report steps, and the
plugin's output style),
2026-11-29. Direction and budgets agreed by the owner in chat (2026-11-29):
the format is the default, it lives in `development.md` (no separate
skill), and it covers every output an Onus skill prints to the person.

Siblings: `review-gates.md` (what blocks) and the planned review-comments
change (how a review is written). The PR comment shape is that change's,
not this one's.

## Problem

- The final message restates the request, recaps every step, hedges, and
  buries the result in the middle.
- Markdown made for a chat window breaks in a terminal: wide tables wrap,
  nested bullets lose their shape, long headers push the result off screen.
- "Be concise" in a prompt does not hold. Length is set by a shape and a
  budget.

## Sources

- OpenAI Codex CLI prompt (`codex-rs/core/gpt_5_codex_prompt.md`): bold
  1–3 word headers; 4–6 one-line bullets ordered by importance; backticks
  for paths and commands; no nesting, no ANSI codes, no dumped files; a
  self-contained answer; the shape depends on the task type.
- Anthropic prompting best practices: say what to do, not what to avoid;
  the prompt's own style leaks into the output; Opus 5 writes longer by
  default and effort does not change that.
- Claude Code output styles: plugins can ship them in `output-styles/`,
  with `keep-coding-instructions: true`.
- clig.dev (human-first output); BLUF (Army Regulation 25-50) and the
  inverted pyramid.
- Nielsen & Morkes (NN/g, 1997): concise +58%, scannable +47%, both with
  objective wording +124% measured usability.
- Zhang et al., "Verbosity Compensation" (UncertaiNLP 2025): verbose
  answers go with higher uncertainty and lower accuracy.
- Borisov et al., YapBench (arXiv 2601.00624): excess length as a metric.
- Renze & Guven, Concise CoT (arXiv 2401.05618): about half the length,
  little loss on most tasks.
- caveman (github.com/JuliusBrussee/caveman): code, commands and errors
  kept exact.

Not taken: caveman's grammar (it costs a human reader); Anthropic's
prose-only block (terminal output is scanned); good/bad example pairs (they
teach surface traits). One shape per output type instead.

## Changes

| # | Change | Where |
| --- | --- | --- |
| 1 | "Output": shapes, budget (3 / 15 / 30 lines), content rules; long reports go to a linked file | `development.md` |
| 2 | Each report step names its shape and nothing more about format | `take-case` 4, `brief` 9, `docket` 6, `charter` 8, `evidence-kit` 4, `petition` 6 |
| 3 | Output style, `keep-coding-instructions: true`. `charter` copies it into the project and sets it as the project default in `.claude/settings.json`; each person can pick another with `/output-style` (owner, 2026-11-29). The plugin offers it as `onus:onus` | `skills/charter/templates/output-styles/onus.md`; `charter` 5; `.claude-plugin/plugin.json` |

## Still owed

- An Exhibit row in "Output", added with the `exhibit` skill (#70).
- `cross-examine`'s output, in the review-comments PR.
- A check script for the budget (lines by shape, nesting, table width),
  under `skills/charter/templates/scripts/` (protected): its own PR.
- A trial on `daiyanze/onus-test`: the same tasks with and without
  "Output"; compare excess length and whether the owner can state the
  result from line 1 alone.
