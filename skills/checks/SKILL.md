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

Before the lock, look for requirements that cannot all hold for the same input (one request, one
data file, one command). Name each such pair in `COVERAGE.md` as a line
`- conflict: R<a> vs R<b>: <the input where they disagree>` (R<n>: line n of the list): one input
where the two requirements ask for two different results. This line is a guess to test, not a
decision: a conflict is only a guess until the work proves it. Write the literal check of each of
the two, and do not choose one: step 7 of the onus skill tells what to do.

A pair that the request itself decides is not a conflict: follow the request. The request decides
it with 'unless', 'except', 'takes precedence', or an example that shows the result. Write such a
pair in `COVERAGE.md` as `- resolved: R<a> vs R<b>: "<the request's own words>"`, and write the
checks as the request says. A requirement that names an input (a request, a flag, a value) decides
that input over one that covers it only in general words ('every', 'all', 'any'): the request asked
for that exception. Write it as a `resolved:` line that quotes the named input, and follow the
specific requirement. It is still a conflict when both requirements name the same input, or both
cover it only in general words.

A project test that asserts what a requirement forbids is not a conflict: the request decides.
Correct that test to the request's words, name the test and the requirement in the report, and do
not stop on it. Only two requirements of the request itself can conflict.

## 3. Make each check tight

- Write the check of each requirement from the request's own words and from each example that
  the request gives. A request example is a value from the request: assert it as written.
- Do not narrow a requirement to a reading that makes it fit another one.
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
