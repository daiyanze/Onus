# Approach: investigate

## When

A question; the result is a finding, no code change.

## Steps

1. State the question in one line, at the top of `findings/<sprint>.md`.
   The workflow is `feature`, with no test step.
2. Trace the code that the question is about.
3. Run what answers the question. Keep each command and the line that
   it prints.
4. Write the finding with its evidence in `findings/<sprint>.md`: the
   answer first, then each claim in the form below. Change no code: a
   change that the finding calls for is a new request.

## Proof

- The finding is `findings/<sprint>.md`. Each claim in it has a command
  and a line that the command prints:

  ```
  - claim: <one sentence>
    command: <a command that a reader can run from the root>
    prints: <one line of its output>
  ```

- One check runs each command again and finds the line. The same check
  fails when the diff from the plan commit touches a path outside
  `findings/` and `evidence/`.
- Why one check holds both: the diff rule alone passes at the plan
  commit, and a check must fail there. This check fails first because
  the finding is not there.

## Do not

Parts of the source that are not taken:

- Do not use the source's fixed output parts (overview, concepts,
  gotchas). A part with no command is a part that no check can run.
- Do not put a judgement in the finding as a claim. It goes in the PR,
  marked `inferred`.
- Do not hand the next step back to a person. No person is in the run.
- Do not call the source's skills (`why`, `unslop`) or write its
  throughput line. Onus ships none of them.

## Source

pstack `investigation` (`cursor/plugins` at `a0ddd1a`,
`pstack/skills/poteto-mode/playbooks/investigation.md`), for the order
of the steps only. No text is copied. The source states no proof:
`Proof` is new work.
