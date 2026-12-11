// level: surface
// `onus verify` two times on the same state that passed: the second run starts no check and no test (the check and
// the test command count their own runs outside the repository: 1 pass of the check, and no new test run), gives
// `pass` with exit 0, prints a verify line that says the state passed before and nothing ran again, and writes no
// file (the evidence file, the run log and `git status` stay as they were). scripts/onus.mjs has 360 lines at most.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, done, fail } from "./lib.mjs";

check(() => {
  const f = done();
  const first = f.onus("verify", "s1");
  if (first.code !== 0 || !first.result.startsWith("verify: pass")) fail(`the first onus verify did not pass: exit ${first.code}, ${first.short}`);
  const tests = f.seen("tests"), ev = f.evidence(), log = f.logText(), status = f.git("status", "--porcelain", "--untracked-files=all");
  const second = f.onus("verify", "s1");
  const problems = [];
  if (f.seen("passes") !== 1) problems.push(`the check counts ${f.seen("passes")} runs, wanted 1`);
  if (f.seen("tests") !== tests) problems.push(`the test command ran again (${tests} -> ${f.seen("tests")} runs)`);
  if (second.code !== 0 || !second.result.startsWith("verify: pass")) problems.push(`second run: exit ${second.code}, "${second.result}"`);
  else if (!/before|already|earlier|previous/i.test(second.result) || !/again|re-?ran|re-?run|not run|nothing ran|no check ran|skipp/i.test(second.result)) problems.push(`the verify line does not say that the state passed before and that nothing ran again: "${second.result}"`);
  const now = f.evidence();
  if (!now || now.text !== ev.text || now.mtime !== ev.mtime) problems.push("evidence/s1.md was written again");
  if (f.logText() !== log) problems.push("the run log changed");
  if (f.git("status", "--porcelain", "--untracked-files=all") !== status) problems.push("git status changed");
  const n = readFileSync(join(ROOT, "scripts", "onus.mjs"), "utf8").replace(/\n$/, "").split("\n").length;
  if (n > 360) problems.push(`scripts/onus.mjs has ${n} lines, wanted 360 at most`);
  if (problems.length) fail(problems.join("; "));
  return `a second onus verify on a state that passed ran no check (1 run) and no test, gave "${second.result.split(". Evidence")[0]}" (exit 0), and wrote no file; scripts/onus.mjs has ${n} lines`;
});
