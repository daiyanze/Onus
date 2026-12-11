# Approach: text-to-checks

## When

The text for agents in a repository (`AGENTS.md`, skills, rule files,
spec documents) has grown, or agents break a written rule again and
again.

## Steps

1. List each file with its size in bytes. List each claim in it.
2. Give each claim one class. It says again what the code or the types
   say: delete it. A script can hold it: write the lint, the type or the
   test, then delete the text. It is a judgement: keep it, in as few
   words as possible.
3. From the transcripts, count the times an agent opened each file
   (`onus tokens`). A file that no run opened is the first to delete.
4. A failure that comes back becomes a test or a lint. It does not
   become new text.

## Proof

- For each rule moved to a script, a check that fails on a fixture that
  breaks the rule.
- A check that the bytes of agent text at the head are fewer than at
  the base.
- The project's tests pass.
- The sprint note has the list of step 1 with the class of each claim.

## Do not

- Do not compare text sets with 3 runs on 1 or 2 tasks. Baseline v1
  showed that n = 3 cannot judge. A comparison uses the trial as the
  unit, n from a pilot, and a rule written before the first run
  (`decisive-bench.md`). That file is in the git history of the Onus
  repository (`docs/plans/`, before 2026-12-11).
- Do not use a model as the judge. Hidden tests give the grade.
- Do not delete judgement text with no comparison. Mark it
  `not verified` in the sprint note. The comparison costs money, so the
  owner starts it.
- Do not delete the text of a skill that is the product. Move its rules
  to the script where a script can hold them.

## Source

A prompt the owner brought on 2026-12-05 (an audit of the text that
agents read, with a blinded ablation). Its sample size and its judge
model are not taken (see "Do not").
