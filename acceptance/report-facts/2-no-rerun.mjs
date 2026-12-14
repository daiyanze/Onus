// onus report and onus report --check run no check again after a passing onus verify of the same work: they take its result.
// When the work changes after that verify, they run the checks again.
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fail, verify, withRepo } from "./repo.mjs";

const box = mkdtempSync(join(tmpdir(), "onus-runs-")), count = join(box, "runs");
const runs = () => (existsSync(count) ? readFileSync(count, "utf8").length : 0);
try {
  withRepo("onus/n1", (r) => {
    r.put("acceptance/n1/REQUEST.md", "say hello\n");
    r.put("acceptance/n1/1-hello.sh", `printf x >> '${count}'\ngrep -q hello app.txt && echo "app.txt says hello"\n`);
    const l = r.onus(["lock", "n1", "--no-tests"]);
    if (l.code !== 0) fail(`lock failed: ${l.out}${l.err}`);
    r.commit("plan: n1");
    writeFileSync(count, "");
    r.put("app.txt", "hello\n");
    r.commit("work");
    verify(r, "n1", 0);
    if (runs() !== 1) fail(`verify ran the check ${runs()} times, expected 1`);
    const d = r.onus(["report", "n1"]);
    if (d.code !== 0 || !/^## n1: pass$/m.test(d.out)) fail(`onus report n1: exit ${d.code}\n${d.out}${d.err}`);
    if (runs() !== 1) fail(`onus report ran the check again after a passing verify of the same work (${runs()} runs)`);
    const filled = d.out.replace("<one sentence>", "app.txt says hello.").replace("- <choice>: <reason>", "- grep: one line").replace("<one sentence; none when pass>", "none");
    const c = r.check("n1", filled);
    if (c.code !== 0) fail(`--check of the filled report: exit ${c.code}\n${c.faults.join("\n")}`);
    if (runs() !== 1) fail(`onus report --check ran the check again after a passing verify of the same work (${runs()} runs)`);
    r.put("app.txt", "hello again\n");
    r.onus(["report", "n1"]);
    if (runs() !== 2) fail(`after a change of the work, onus report must run the check again (${runs() - 1} new runs, expected 1)`);
  });
} finally { rmSync(box, { recursive: true, force: true }); }

console.log("onus report takes the result of a passing verify of the same work, and runs the checks again after a change.");
