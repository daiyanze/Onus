# Coverage of a3-note

- not covered: Plan: `docs/plans/assurance-layer.md`, "Build order", the additions. (Background.)
- not covered: The owner chose (chat, 2026-12-04) to build all additions before the tests. (Background.)
- not covered: Rewritten from the old [sprint-close] issue; the old text is in the edit history. (Background.)
- not covered: A sprint ends with one PR, `sprint/<name>` into the default branch. (Needs a real sprint on the hosted service.)
- not verified: Its body is the sprint note, a file `notes/<name>.md`, 40 lines at most, with these parts in this order, each a line that starts with the bold label: **Adds**, **Why this shape**, **Ideas** (1 to 3), **Choices**, **Try it** (5 minutes), **Evidence**, **Not done**, **Protected files** (when the sprint changed one). (Check 1 proves what `onus note` passes and fails. No check sees the body of a PR, a note with no idea, a "Try it" that takes 5 minutes, or that "Protected files" is there when the sprint changed one.)
- not verified: `onus note <file>` (no tokens) fails a note that is too long, lacks a part, has the parts in another order, has more than 3 ideas, or names an evidence file `evidence/<x>.md` that is not in the repository. (Check 1 proves the five faults, with no network. It does not prove "no tokens" in another way.)
- not verified: `skills/onus/workflows/sprint.md`: how the agent closes a sprint (the note, the PR, the evidence of each sprint as a PR comment). (Check 3 reads the text. It does not see an agent follow it, or a comment on the hosted service.)
- not verified: The agent does not merge this PR. (Check 3 is a text check on a rule about a merge on the hosted service.)
