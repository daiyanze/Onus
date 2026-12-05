// Criterion (point 3): the writer's brief is a new file, skills/onus/writer.md,
// 40 lines at most, and the steps Build, Verify and Deliver are there: the
// writer does the work in commits, runs `onus verify` until it passes,
// commits evidence/<sprint>.md and opens the PR. The words of each step are
// the writer's to choose; the check looks for what each step does.
import { WRITER, fail, find, lineCount, ok, readNew, steps } from "./lib.mjs";

const text = readNew(WRITER);
const n = lineCount(text);
if (n > 40) fail(`${WRITER} has ${n} lines; 40 at most`);
const list = steps(text);
if (list.length < 3) fail(`${WRITER} has ${list.length} numbered steps; the writer follows steps (Build, Verify, Deliver), so 3 at least`);
const need = {
  "Build: a step that does the work in commits": [["the work", /\b(build|work|implement)/i], ["commits", /\bcommit/i]],
  "Verify: a step that runs `onus verify` until it passes": [["onus verify", /\bonus verify\b/], ["until it passes", /\buntil\b|\bagain\b|\bfix\b|\bre-?run/i]],
  "the evidence file evidence/<sprint>.md": [["evidence/<sprint>.md", /evidence\/<sprint>\.md/]],
  "Deliver: a step that opens the PR": [["open or push", /\bopen|\bpush|\bcreate/i], ["the PR", /\bPR\b|pull request/i]],
};
const missing = Object.entries(need).filter(([, want]) => find(list, want).missing.length).map(([k]) => k);
if (missing.length) fail(`the steps of ${WRITER} lack: ${missing.join("; ")}`);
ok(`${WRITER} has ${n} lines (40 at most) and ${list.length} steps: build in commits, onus verify until it passes, evidence/<sprint>.md, open the PR`);
