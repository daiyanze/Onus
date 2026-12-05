# Approach: refactor

## When

The structure changes, the behaviour must not.

## Steps

1. Pin the behaviour. The author writes checks on the real surface for
   the behaviour that must stay. They pass now. A type check or a lint
   does not pin it.
2. Name the target shape in one line: the files, the types and the
   calls as they would be if built today. The author writes one
   structure check for it. It fails now.
3. Lock: `onus lock <sprint> --tests "<command>" --approach refactor`,
   with one `--keep <file>` for each check of step 1.
4. Delete before adding, dead code first: code with no caller, a
   wrapper with one caller, a rule that is held two times.
5. Move in small steps, each with the checks green. Move each caller,
   then remove the old path, in the same step.
6. `onus verify <sprint>`.

## Proof

This is the one case where a check does not fail first. `onus lock`
takes `--keep` for this approach only, and one check must still fail.

- Behaviour checks that pass at the plan commit and at the head
  (`--keep`). `onus ci` runs each again in a clean copy of the plan
  commit: a kept check that fails there is tamper.
- One structure check, the reason for the refactor, that fails at the
  plan commit and passes at the head.
- The project's test count does not fall: a kept check holds the count
  at the plan commit, and the count at the head is not lower.

## Do not

Parts of the source that are not taken:

- Do not judge the result by "less load on the reader". No script can
  hold that; the structure check is the measure.
- Do not make the pin a choice for large changes only. Here each
  refactor has it, locked.
- Do not rebase the commits into order at the end. The plan commit must
  stay the parent of the work; make the commits in order as you go.
- Do not give the edits to a subagent with a named model, and do not
  call the source's principle skills or `architect`. Onus ships none.
- Do not open the PR with a playbook. The skill delivers.

## Source

pstack `refactoring` (`cursor/plugins` at `a0ddd1a`,
`pstack/skills/poteto-mode/playbooks/refactoring.md`), for the order of
the steps only. No text is copied. The source states no proof: `Proof`
is new work.
