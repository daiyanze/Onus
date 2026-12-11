// level: surface
// With copies of onus.mjs, onus-more.mjs and onus-probe.mjs alone (no onus-lead.mjs): `onus status` and `onus ci`
// work, and `onus brief`, `onus examine` and `onus tokens` each stop with one line that names scripts/onus-lead.mjs.
import { fixture, fail } from "./lib.mjs";
const f = fixture(["onus.mjs", "onus-more.mjs", "onus-probe.mjs"]);
try {
  const s = f.run("status");
  if (s.exit !== 0) fail(`onus status with no onus-lead.mjs: exit ${s.exit}: ${s.all.trim()}`);
  const c = f.run("ci", "--base", "HEAD");
  if (c.exit !== 0 || !/^ci: pass/m.test(c.all)) fail(`onus ci with no onus-lead.mjs: exit ${c.exit}: ${c.all.trim()}`);
  for (const args of [["brief", "s1"], ["examine", "s1", "--base", "HEAD"], ["tokens", "s1", "x.jsonl"]]) {
    const r = f.run(...args);
    if (r.exit === 0 || !r.all.includes("scripts/onus-lead.mjs")) fail(`onus ${args[0]} with no onus-lead.mjs: exit ${r.exit}, and the output does not name scripts/onus-lead.mjs: ${r.all.trim()}`);
    if (r.all.trim().split("\n").length !== 1) fail(`onus ${args[0]} with no onus-lead.mjs prints more than one line: ${r.all.trim()}`);
  }
} finally { f.clean(); }
console.log("With no onus-lead.mjs, onus status and onus ci work, and brief, examine and tokens each name the missing file in one line.");
