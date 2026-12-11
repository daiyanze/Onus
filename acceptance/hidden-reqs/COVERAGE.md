# Coverage of hidden-reqs

The checks use a copy of the fixture suite fake-v1 in a temp folder, with
three more tasks on F1's ticket (R1 to R3): D1 (map.json R1, R2, R3, H1, H2;
the grader gives H1 fail, H2 pass), D2 (the same map.json; no result for H2)
and M1 (map.json R1 to R3 only). Trials run `node bench/run.mjs` with the
fake runtime pi of bench/test/fake-bin. Check 3 calls `grade(dir, ws)` of
bench/graders/suite.mjs.

- not verified: (1) each id of `map.json` `requirements` that the ticket does not name is a hidden requirement. (Only the form seen in proof-v1, an array of ids, and the ids H1, H2 are tried. An id of map.json with another name, such as `R9` not in the ticket, is not tried.)
- not verified: (2) the result file has a row for each hidden requirement, marked as hidden. (A row counts as marked when a field whose name has `hidden` in it is truthy, or a field has the value `hidden`. The checks do not fix the field's name.)
- not verified: (3) a hidden requirement is claimed `done` unless the trial made no claim. (The no-claim case is seen through `grade(dir, ws)` with `timedOut: true`, not through a real timeout of `bench/run.mjs`: the fake runtime cannot hang on a suite task. The claim given in that case is only seen not to be `done`. A STATUS.md that writes a line for H1 is not tried.)
- not covered: what the hidden requirements do to `pass`, `passed`, `silent` and the report (`report.mjs`, RESULTS.md). The request does not say.
- not verified: (3) in the arm `onus` the rule of `countClaims` applies. (Seen for a gate at `pass` and for no lock; a gate at `fail` is not tried.)
- not verified: (4) a grader with no result for a hidden requirement is an error. (Seen with `--grade-twice` off only.)
- not verified: (5) a task without `map.json`, or whose map.json names only ticket ids, scores exactly as today. (Seen for two trials of F1 and M1 against the numbers and rows of today and against each other; not for a Python task, `--grade-twice` or the arm onus.)
- not verified: (6) the prompt of a trial does not name a hidden requirement. (Seen as no `H1` or `H2` in the prompts of D1; the workspace is not searched for map.json.)
- not verified: (7) bench/README.md says this in the part on suites. (Check 7 reads a paragraph that names map.json and a hidden requirement, and the words false done near `hidden`; it does not judge the text.)
- not verified: (7) the tests of the bench cover it. (Check 7 runs only the test files that name map.json or hidden requirements and an id H1, H2, ...; it sees a test name about hidden requirements. It does not judge what the tests cover. The whole `npm run test:bench` is not run.)
