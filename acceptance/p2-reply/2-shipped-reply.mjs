// Criterion 2: TEMPLATE.md, feature.md, bugfix.md, examine.md and sprint.md
// in skills/onus/workflows/ have their Reply part: the heading `## Reply`
// after `## Note`, with 1 to 6 lines under it, in a file of 40 lines at most
// that `onus workflow` passes (exit 0). Each other file of the folder passes
// too. TEMPLATE.md no longer tells a project to keep "four parts".
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, SHIPPED, check, count, fail, fixture, onus, short, today } from "./lib.mjs";

const NAMED = ["TEMPLATE.md", "feature.md", "bugfix.md", "examine.md", "sprint.md"];
check(() => {
  today();
  if (!existsSync(join(ROOT, SHIPPED))) fixture(`${SHIPPED} is missing`);
  const all = readdirSync(join(ROOT, SHIPPED)).filter((f) => f.endsWith(".md")).sort();
  const sizes = [];
  for (const f of NAMED) {
    if (!all.includes(f)) fail(`${SHIPPED}/${f} is not there`);
    const text = readFileSync(join(ROOT, SHIPPED, f), "utf8");
    const rows = text.trimEnd().split("\n");
    const heads = rows.map((l, i) => [/^##\s+(.+?)\s*$/.exec(l)?.[1], i]).filter(([name]) => name);
    const names = heads.map(([name]) => name).join(", ");
    if (names !== "When, Proof, Steps, Note, Reply") fail(`${SHIPPED}/${f} has the parts "${names}"; wanted When, Proof, Steps, Note, Reply, once each and in this order`);
    const body = (k) => rows.slice(heads[k][1] + 1, heads[k + 1]?.[1] ?? rows.length).filter((l) => l.trim());
    if (!body(3).length) fail(`${SHIPPED}/${f}: Note is empty; Note stays, for the PR body`);
    const reply = body(4);
    if (!reply.length) fail(`${SHIPPED}/${f}: Reply is empty`);
    if (reply.length > 6) fail(`${SHIPPED}/${f}: Reply has ${reply.length} lines; 6 at most`);
    if (count(text) > 40) fail(`${SHIPPED}/${f} has ${count(text)} lines; 40 at most`);
    sizes.push(`${f} ${reply.length}`);
  }
  if (/\bfour\s+parts\b/i.test(readFileSync(join(ROOT, SHIPPED, "TEMPLATE.md"), "utf8"))) fail(`${SHIPPED}/TEMPLATE.md still says "four parts"; a workflow has five`);
  for (const f of all) {
    const r = onus(ROOT, "workflow", `${SHIPPED}/${f}`);
    if (r.code !== 0) fail(`${SHIPPED}/${f}: wanted exit 0 from \`onus workflow\`, got ${short(r)}`);
  }
  return `each of ${NAMED.join(", ")} in ${SHIPPED}/ has ## Reply after ## Note with 1 to 6 lines (${sizes.join(", ")}), is 40 lines at most, and passes onus workflow (exit 0), as do all ${all.length} files of the folder`;
});
