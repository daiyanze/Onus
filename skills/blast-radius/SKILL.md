---
name: blast-radius
description: Find what a change could break outside the diff, and prove the one fact that makes it safe by running real code. Use for "blast radius of X", "what could this break", or a small diff you do not trust, before the PR of an Onus sprint.
disable-model-invocation: true
---

<!-- Adapted from pstack's blast-radius skill (github.com/cursor/plugins, pstack/skills/blast-radius, MIT, Copyright (c) 2026 Lauren Tan; see LICENSE). Changed for Claude Code and Onus. -->

# Blast radius

Onus checks prove what the request asked for. They do not prove that nothing else broke. This
skill looks at what the checks do not reach. A list of callers is not the job: `grep` gives that
in a second. The job is the breakage that `grep` does not show.

## Do not trust your own text

A blast-radius text that sounds right is worth nothing: it sounds right whether it is true or not.
Find the one or two facts that the safety depends on, and prove them by running code.

For each fact, get as far down this list as is cheap, and say where you stopped:

1. You said so. Worth nothing alone.
2. You pointed at the line: a real `file:line`, or the source of the library.
3. You showed that the bad case cannot happen: you walked it step by step.
4. You ran it: a script or test that calls the real code and fails loud if you are wrong.
5. You reproduced it in the running app.

Step 4 is usually one small script that imports the library the app ships and calls the function.

## Steps

1. **Read the change.** `git diff <base>...HEAD`, `git log <base>..HEAD`, or `gh pr diff <n>`.
   List the symbols that it adds, changes and deletes, and what now happens differently, also
   what the diff does not spell out.
2. **Find the one fact that makes it safe.** Most changes that look risky are safe because of one
   fact ("this call only drops cache entries that are already dead"). If it holds, most risks are
   cleared. Spend your time here, not on a long list of maybes.
3. **Look where grep stops.** The source of each library that you call, its pinned version in the
   lock file and any local patch. When code runs: microtasks, teardown, retries. What a symbol
   search misses: JSON of an API, a DB column, a wire format, another language that reads the
   same bytes, a feature flag, code three hops away.
4. **Be honest about each risk.** A real chance and a real cost. Keep the confirmed risks; list
   the cleared ones apart. Cite a real `file:line`. A search that finds nothing is an answer.
   Never make up a caller or an API.
5. **Prove the one fact.** Write a script or test that runs the real code, run it, and paste the
   output.
6. **A large change (only when the person asks).** Give the same question to a subagent with no
   context from you, and merge the answers. A second reader finds other bugs.

## Onus

- A confirmed risk is behaviour that holds now and must keep holding, so it is not a check (a
  check that passes now is refused). Add it as a project test in the work: `onus verify` runs it
  with `--tests`, and a deleted test or a `skip` is tamper.
- Run this before the lock too, when the request touches shared code: each risk is a line in
  `acceptance/<sprint>/COVERAGE.md` (see the checks skill).
- A risk with no test goes in the PR under "what no check proves".

## Report

- **What it does.** What changed, also the part that is not clear from the diff.
- **The one fact that makes it safe.** The fact, the step it reached, the proof; or "unproven".
- **Risks.** How each breaks, `file:line`, how likely, how bad, how to check. Paste the proof.
- **Cleared.** What you checked and why it is fine.
- **Before merge.** The cheapest test or repro that catches the real bug, with the script.

Remove anything private before the report goes anywhere public.
