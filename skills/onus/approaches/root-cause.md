# Approach: root-cause

## When

A defect whose cause is not known.

## Steps

1. Reproduce the defect on the real surface: the command, the request
   or the screen of the report. Keep the output.
2. List the possible causes, each as one line that can be false.
3. Cut the set in half each pass. Take the split that drops the most
   causes, and get runtime evidence for it: a log line, or a value read
   while the code runs. Write each dropped cause with the evidence that
   dropped it. Stop when one cause is left.
4. Before the fix, the author writes a check on the first place that
   went wrong. It fails now. `onus lock <sprint> --add <file>` adds it.
5. Make the smallest fix at that place. Remove the logs of step 3.
6. Run the same surface again, then `onus verify <sprint>`.

## Proof

- A check on the reported surface fails at the plan commit with the
  reported symptom, not with a setup error (`onus lock --symptom`), and
  passes at the head.
- `findings/<sprint>.md` names the cause (`cause:`), the command and
  the output line that showed it (`shown by:`), and each cause that was
  dropped with the evidence that dropped it (one `dropped:` line for
  each). A check reads that file; it fails while the file is not there.
- A check on the first place that went wrong (step 4), so that a guard
  around the symptom does not pass.

## Do not

Parts of the source that are not taken:

- Do not give the hunt and the fix to subagents, or name a model for
  them. One writer holds the evidence; the runtime chooses the model.
- Do not put the commits in order by hand to show "fails, then
  passes". The plan commit and `--add` hold that order.
- Do not open the PR with a playbook, and do not paste the two runs in
  the reply. The skill delivers; the evidence file has both runs.
- Do not call the source's skills (`why`, `architect`, `tdd`,
  `interrogate`) or `/loop`. Onus ships none of them.
- Do not skip the failing check because a test costs much. With no
  check that fails first there is no proof.

## Source

pstack `bug-fix` (`cursor/plugins` at `a0ddd1a`,
`pstack/skills/poteto-mode/playbooks/bug-fix.md`), for the order of the
steps only. No text is copied. The source states no proof: `Proof` is
new work.
