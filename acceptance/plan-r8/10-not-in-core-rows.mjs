// Criterion: the table "Not in the core" holds the new work, each item with a
// reason to add: `Uses`, `Reply`, the depth approaches (`root-cause`,
// `refactor`, `investigate`) and the cover (`perf`, `prototype`, `no-fit`).
import { fail, notInCore, ok, plan } from "./lib.mjs";

const t = notInCore(plan());
const names = ["Uses", "Reply", "root-cause", "refactor", "investigate", "perf", "prototype", "no-fit"];
const faults = [];
for (const n of names) {
  const r = t.rows.find((cells) => new RegExp("`" + n + "[`:]").test(cells[1] ?? ""));
  if (!r) faults.push(`no row names \`${n}\` in its "Addition" cell`);
  else if (!(r[2] ?? "").trim()) faults.push(`the row of \`${n}\` has no reason to add`);
}
if (faults.length) fail(faults.join(" | "));
ok(`the table "Not in the core" names ${names.map((n) => `\`${n}\``).join(", ")}, each with a reason to add`);
