// Criterion 2: each file in skills/onus/workflows/ passes `onus workflow`,
// run at the root on the shipped path. TEMPLATE.md is one of them, and it
// has the four parts in order with a line under each.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, SHIPPED, check, fail, fixture, onus, short, today } from "./lib.mjs";

check(() => {
  today();
  if (!existsSync(join(ROOT, SHIPPED, "feature.md"))) fixture(`${SHIPPED}/feature.md is missing`);
  const files = readdirSync(join(ROOT, SHIPPED)).filter((f) => f.endsWith(".md")).sort();
  if (!files.includes("TEMPLATE.md")) fail(`${SHIPPED}/TEMPLATE.md is not there (found: ${files.join(", ")})`);

  const lines = readFileSync(join(ROOT, SHIPPED, "TEMPLATE.md"), "utf8").split("\n");
  const heads = lines.map((l, i) => [/^##\s+(\S+)\s*$/.exec(l)?.[1], i]).filter(([name]) => name);
  const names = heads.map(([name]) => name);
  if (names.join(" ") !== "When Proof Steps Note") fail(`TEMPLATE.md has the parts "${names.join(", ")}"; wanted the headings ## When, ## Proof, ## Steps, ## Note, in this order`);
  for (const [k, [name, at]] of heads.entries()) {
    const body = lines.slice(at + 1, heads[k + 1]?.[1] ?? lines.length);
    if (!body.some((l) => l.trim())) fail(`TEMPLATE.md has no line under ## ${name} on what it must hold`);
  }

  for (const f of files) {
    const r = onus(ROOT, "workflow", `${SHIPPED}/${f}`);
    if (r.code !== 0) fail(`${SHIPPED}/${f}: wanted exit 0 from \`onus workflow\`, got ${short(r)}`);
  }
  return `onus workflow passes each of the ${files.length} files in ${SHIPPED}/ (exit 0): ${files.join(", ")}; TEMPLATE.md has When, Proof, Steps, Note in order, with a line under each`;
});
