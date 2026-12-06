// `onus lock --tests` with a failing command: the command runs one time, the lock is made, `testsAtLock` holds the exit
// and the last 20 lines, and a `warning:` line says that the tests fail before the work and that `onus verify` cannot pass.
import { join } from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { check, fail, plannedWithTests, repo, tmp } from "./lib.mjs";

check(() => {
  const f = repo();
  const count = join(tmp(), "runs");
  const r = plannedWithTests(f, `echo run >> '${count}'; for i in $(seq 1 30); do echo "line $i"; done; exit 3`);
  const runs = existsSync(count) ? readFileSync(count, "utf8").split("\n").filter(Boolean).length : 0;
  if (runs !== 1) fail(`the test command ran ${runs} times at the lock, not 1`);
  const t = f.lock().testsAtLock;
  if (!t || t.exit !== 3) fail(`testsAtLock is ${JSON.stringify(t)}, not one with exit 3`);
  const want = Array.from({ length: 20 }, (_, i) => `line ${i + 11}`).join("\n");
  if (typeof t.output !== "string" || t.output.trim() !== want) fail(`testsAtLock.output is not the last 20 lines (line 11 to line 30): ${JSON.stringify(t.output)}`);
  const warn = r.lines.find((l) => l.startsWith("warning:"));
  if (!warn || !warn.includes("onus verify")) fail(`no line starts with "warning:" and names onus verify; output: ${r.short || "(none)"}`);
  return "onus lock --tests with a failing command runs it one time, makes the lock with testsAtLock {exit 3, the last 20 lines}, and prints a warning: line that names onus verify";
});
