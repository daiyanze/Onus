# fake-v1: an invented suite for the bench's own tests

It has the layout of a suite in an onus-test checkout (`hidden/<suite>/`) and
nothing of a real one. The tests build its base repository in a temp folder
and write `base.json` there (`bench/test/suite.test.mjs`).

`tasks/P1` is a Python task. Its `base.json` (written by the tests) has
`python`, so the bench gets its checkout and venv from `setb/env.mjs`, an
invented helper with the shape of a suite's own. `test.patch` stands for a
hidden test patch: no workspace may hold it.
