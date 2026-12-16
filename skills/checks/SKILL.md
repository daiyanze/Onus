---
name: checks
description: Turn a request into tight Onus checks before `onus lock`, and write down each requirement that no check covers. Use at step 2 of /onus, or when a person asks for checks or a coverage list for a request.
---

# Checks: from a request to checks that a wrong change fails

A locked check proves only what it tests. A loose check passes for wrong work, and a criterion
with no check is not proved at all. This skill makes the checks tight and makes the gaps visible
before the lock. The file rules are in "A check" of the onus skill.

## 1. List the requirements

Read `REQUEST.md` and write each requirement as one line that a user could observe. When the
sprint has a `BRIEF.md` (the `/brief` interview), each Evidence line in it is a requirement, and so
is each Done when and Must not change line. Add the ones
the request implies and does not say:

- the error cases: a wrong, empty or missing input, and what the user sees then;
- the edges: zero, one, many, a large input, a name with spaces or Unicode;
- the paths in: each command, flag, route or API that reaches the new behaviour;
- what must not change: the old output, the old flags, the old file format;
- what the user reads: help text, error words, docs that the request names.

## 2. Give each requirement a kind

- **check**: new behaviour. It fails now and passes after the work. Write a check only for new
  behaviour; one check can prove several requirements on the same user path (most requests need
  1 to 4 checks).
- **test**: behaviour that holds now and must keep holding. When a project test covers it, name
  that test and write no check (a check that passes now is refused anyway). With no such test,
  plan a new one in the work. The test command of `--tests` runs it at verify, and a deleted
  test or a `skip` is tamper.
- **none**: no script can decide it (a taste, a wording, a speed with no number). Say why.

When an edge case is not clear (what the user must see), ask the person. Do not write `none`
only to go on: `none` is only for a requirement that no script can decide.

Write the list to `acceptance/<sprint>/COVERAGE.md`, one line each:
`- <requirement> | check 2-json-flag.mjs` or `| test test/export.test.mjs` or `| none: <why>`.
The lock holds this file, so the list cannot get shorter after the lock. `onus report` copies
the `test` and `none` lines into the PR under "What no check proves".

## 3. Make each check tight

- Run the path that a user runs: the CLI, the HTTP route, the public import. Not a private
  function, not a grep of the source.
- Assert the exact output that the user sees (a value, a line, a status), not only the exit code.
- Use two or more inputs with different answers, so that a hard-coded answer fails.
- Pair a success with a refusal: the good input works and the bad input is refused, with words.
- Use values the work cannot guess from the check's name (a random-looking id, a real date).
- Clean up: a temp folder from `mkdtemp`, removed at the end.
- The first comment lines of a check are shown to the person as is (`onus lock --confirm`): say
  only what the check proves, not how or why it was written.
- Do not pin a count, a date or an exact output format that a later change or a project test can
  break: match the key words, not a whole line with `^` and `$`.

## 3a. Inputs that you did not pick (generated inputs)

A check with inputs that you picked can share your reading of the request. Use generated inputs
only when the request has one of these requirements, not for each check:

- **A property check**: a requirement that holds for every input (a round trip such as
  parse(print(x)) = x, an invariant such as "the total is never negative", idempotent: doing it
  twice gives the same result as once, or the same result as a naive version). Write a seeded
  random loop in plain code over a few hundred inputs (edges included: empty, zero, Unicode),
  and print the seed and the input on a fail. Add no new package: use fast-check or Hypothesis
  only when the project already has it.
- **A differential check**: a "must not change" requirement on a path that the work changes, with
  no project test that covers it. Write the sha of the base commit in the check; at run time make
  a temp copy of it (`git worktree add --detach <temp folder> <sha>`, removed at the end), give the
  same inputs to the base and to the work, and compare the outputs. Write the intended differences
  as a list in the check, each with the requirement that asks for it. The base and the work are the
  same now, so pair the comparison with the new behaviour in the same check: it fails now for lack
  of the new behaviour, and the lock takes it.

The kind in `COVERAGE.md` stays `check`.

## 4. Attack each check before the lock

For each check, think of the cheapest wrong change that passes it: a stub, a constant, a flag
that is parsed and ignored, a message printed with no effect. If one exists, tighten the check.
A check that you cannot tighten goes to `COVERAGE.md` as `none` with the reason.

## 5. Prove each check both ways before the lock

1. Run each check now: it fails for lack of the work, not for a setup error.
2. A scratch implementation only for a check that asserts a value that you computed yourself
   (not a value from the request, the code, or a command that you ran): make a temp copy of the
   repository, write a short scratch implementation there, and run the check in it. A check
   that fails there is wrong: correct the check, not the implementation. Discard the temp copy;
   do not keep it for the work.

## Done

Each line of step 1 is in `COVERAGE.md` with a kind; each `check` file fails now and passes on a
correct implementation. Then go on with `onus lock`.
