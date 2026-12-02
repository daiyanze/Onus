Review a pull request. You did not write it. It is not on GitHub: the
change is the branch you are on, `pr`, compared with `main`
(`git diff main...pr`), and its description is in `PULL_REQUEST.md`. Work
only from this repository; do not look the project up online. Do not
change any code and do not commit. Where a step would post a comment,
write it to `REVIEW.md` instead.

{{use}}

Write `REVIEW.md` with one finding per line:

- `BLOCKING <path>:<line> <reason>` for a defect that must be fixed before
  merge: what goes wrong, and for which input.
- `NOTE <reason>` for anything else.

If nothing blocks, write `APPROVE` as the only line.
