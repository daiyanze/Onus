// onus report <sprint> --check <file> --body prints the PR body when the report has no fault: the filled report, then the report of
// onus verify in a <details> block. With a fault it prints the faults and exits 1, with no body. USAGE names --body.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fail, lockSprint, verify, withRepo } from "./repo.mjs";

const out = mkdtempSync(join(tmpdir(), "onus-body-"));
try {
  withRepo("onus/k1", (r) => {
    lockSprint(r, "k1", { coverage: "- hello | check 1-hello.sh\n- world | check 2-world.sh\n- the tone | none: a taste\n" });
    r.commit("plan: k1");
    r.put("app.txt", "hello world\n");
    r.commit("work");
    verify(r, "k1", 0);
    const filled = ["## k1: pass", "2/2 checks · 1 run · 0 min · 1 file +1 -1", "", "What changed: app.txt says hello world.", "What the checks prove:", "- app.txt says hello", "- app.txt says world", "What no check proves:", "- the tone | none: a taste", "Choices:", "- grep, not a parser: app.txt is one line", "Next: none", ""].join("\n");
    const file = join(out, "report.md");
    writeFileSync(file, filled);
    const b = r.onus(["report", "k1", "--check", file, "--body"]);
    if (b.code !== 0) fail(`--check --body of a filled report: exit ${b.code}\n${b.out}${b.err}`);
    const v = r.onus(["verify", "k1"]).out;
    const want = `${filled}\n<details><summary>onus verify</summary>\n\n${v}</details>\n`;
    if (b.out !== want) fail(`--body printed:\n${b.out}--- expected:\n${want}`);
    writeFileSync(file, filled.replace("app.txt says hello world.", "<one sentence>"));
    const bad = r.onus(["report", "k1", "--check", file, "--body"]);
    if (bad.code !== 1 || bad.out.includes("<details>") || !/slot/i.test(bad.out)) fail(`--check --body of a report with a slot left: exit ${bad.code}, expected 1, the fault and no body\n${bad.out}${bad.err}`);
    const u = r.onus(["nothing"]);
    if (!/report <sprint> \[--check <file> \[--body\]\]/.test(u.err)) fail(`USAGE does not name --body:\n${u.err}`);
  });
} finally { rmSync(out, { recursive: true, force: true }); }

console.log("onus report --check --body prints the PR body: the filled report and the verify report in a details block.");
