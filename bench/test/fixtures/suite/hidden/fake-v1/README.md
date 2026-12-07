# fake-v1: an invented suite for the bench's own tests

It has the layout of a suite in an onus-test checkout (`hidden/<suite>/`) and
nothing of a real one. The tests build its base repository in a temp folder
and write `base.json` there (`bench/test/suite.test.mjs`).
