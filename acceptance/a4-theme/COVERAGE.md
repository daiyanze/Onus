# Coverage of a4-theme

One check for each point of the request, with the point's number. Check 8
runs the whole bench test suite (`npm run test:bench`, about a minute); no
other check runs it.

- not verified: `bench/themes/t1-hard/` holds `REQUIREMENTS.md` with the 23 requirements R01 to R23, `HOUSE-RULES.md`, `seed/ledger.mjs`, `seed/test/ledger.test.mjs`, `suite.sha256` (64 hex characters), and `acceptance/` with `REQUEST.md`, `COVERAGE.md` and 12 check files whose names start with a digit. (Check 1 sees the files, the 23 IDs and the form of the hash. It cannot see that the hash is the hash of the hidden suite, which is not in this repository, or that the requirements and the checks are good ones.)
- not verified: Each check file of `bench/themes/t1-hard/acceptance/`, run with `node` from the root of a copy of the seed, ends with an exit code that is not 0, and it leaves the copy as it was. (Check 4 runs each file by its path in the theme folder, with the copy as working directory. It does not judge why a file fails: a file that crashes also ends with a code that is not 0.)
- not verified: A theme with a `seed/` folder starts from it. (Check 5 proves it for `t1-hard`, the one theme with a seed; no check makes a second theme with a seed.)
- not verified: `npm run test:bench` passes, and `bench/test/` has a test for point 5 and a test for point 7 on `t0` with a fixture grader. (Check 8 runs the suite. For the two tests it is a text check: a test file calls `prepare("t1-hard"`, and a test file names `bugsCaught` and `t0`. It does not see what they assert, or that the grader is a fixture.)
- not verified: `bench/README.md` says how to run `t1-hard` and how `suite.sha256` is made. (Text check 9: a command line with `--checkpoints t1-hard`, and the name `suite.sha256`. A person judges whether the sentences say how.)
- not covered: Not in this request: any trial with a real model; a change to `t1`; the arms `gate` and `examine`. (No check sees that `bench/themes/t1/` is unchanged or that no arm was added.)
