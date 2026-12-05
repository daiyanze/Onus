# Approach: prototype

## When

One open design choice that a small run can settle.

## Steps

1. Name the open choice and one criterion: the line `criterion:` in
   `findings/<sprint>.md`. The workflow is `feature`.
2. Make 2 or 3 small versions of the choice, each in
   `prototype/<sprint>/<version>/` and each in its own commit.
3. Compare them on the criterion: run each version on its real surface
   and write what you see, as its `result:`.
4. Keep one and delete the others: write `kept:`, then delete the
   folder of each other version in one commit. The real build is a new
   request.

## Proof

- The finding is `findings/<sprint>.md`. It names the criterion, the
  result of each version, and the version that is kept:

  ```
  criterion: <one sentence that a run can settle>
  - version: <name>
    result: <what the run showed, on the criterion>
  - version: <name>
    result: <what the run showed, on the criterion>
  kept: <name>
  ```

- One check reads the finding and the history. There are 2 or 3
  versions. Each has a commit after the plan commit that adds its
  folder. At the head the folder of the kept version is there, and the
  folders of the others are deleted.
- The check fails at the plan commit, because the finding is not there.
- The PR names the criterion and the result of each version.

## Do not

Parts of the source that are not taken:

- Do not ask a person to choose a direction or a version. No person is
  in the run: the criterion chooses, and the PR gives the reason.
- Do not compare on more than one criterion. Two criteria can disagree,
  and then no version wins.
- Do not keep the lost versions behind a switch. Code that no one runs
  stays in the project; the history has each version.
- Do not judge a version by its code or by a picture alone. Run it.
- Do not build the real feature here. A prototype settles one choice.

## Source

pstack `prototype` (`cursor/plugins` at `a0ddd1a`,
`pstack/skills/poteto-mode/playbooks/prototype.md`), for the order of
the steps only. No text is copied. The source states no proof:
`Proof` is new work.
