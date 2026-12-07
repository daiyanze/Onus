# Coverage

- not verified: The proof is the runtime trial of `docs/trial/README.md`, run on 2026-12-07 with Claude Code 2.1.323 and Onus 2742c50: run 1 gave `pass` after 1 start, run 2 gave `pass` after 0 starts, run 3 gave `pass after 2 starts` (start 2 was the continue), and the measure step found no Onus skill or hook in the runtime's context. (Check 4 only sees that each file points to the trial. No check can see the real runs; their results come from the person's report.)
- not verified: Codex stays not confirmed: it did not run. (Checks 1 to 3 see that the docs still say Codex is not confirmed. No check can see that Codex did not run.)
- not verified: Mark the Claude Code loop of `onus run` as confirmed (checks 1 to 3 read the words of the three files; they cannot judge every way a writer could say "confirmed" or "not confirmed").
