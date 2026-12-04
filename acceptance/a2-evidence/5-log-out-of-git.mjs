// What: the run log is not a file that git tracks. Done when: the no-progress
// stop of `onus run` still stops after the same failing set. The stop exists
// today, so one fixture asks both: the runs leave nothing in the work tree but
// the evidence file, and the stop still comes.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { changes, check, fail, repo, says, tmp } from "./lib.mjs";

const STOP = 5; // runs with the same failing set
const MAX = 8;

check(() => {
  const f = repo();
  f.git("checkout", "-q", "-b", "work");
  f.plan("s1", "1-hello.sh", says("app.txt", "hello"));
  const before = f.files();
  const count = join(tmp(), "starts");
  // The agent of this fixture does no work: each start only leaves a mark outside the repository.
  const mark = 'echo start >> "$A2_COUNT"';
  const r = f.onus(["run", "s1", "--start", mark, "--continue", mark, "--max", String(MAX)], { A2_COUNT: count });
  let starts = 0;
  try { starts = readFileSync(count, "utf8").split("\n").filter(Boolean).length; } catch { /* no start at all */ }
  if (r.code !== 3 || starts !== STOP) fail(`onus run with an agent that changes nothing gave exit ${r.code} after ${starts} starts, not exit 3 (blocked) after ${STOP} of at most ${MAX}: ${r.last} ${r.err}`);

  const left = changes(before, f.files()).filter((c) => c !== "+evidence/s1.md");
  if (left.length) fail(`after ${STOP} runs the work tree holds more than evidence/s1.md: ${left.join(" ")}`);
  f.commitAll("what a writer commits with git add -A");
  const tracked = f.git("ls-files").split("\n").filter((p) => !p.startsWith("acceptance/s1/") && p !== "app.txt" && p !== "evidence/s1.md");
  if (tracked.length) fail(`git add -A after the runs tracks more than the evidence file: ${tracked.join(" ")}`);
  return `onus run stops as blocked after ${STOP} runs with the same failing set, and the runs leave only evidence/s1.md in the work tree: no log for git to track`;
});
