// Criterion 6: skills/onus/approaches/INDEX.md has one line for the
// approach: its name and the text of its When. Proved on the real surface
// too: in a temporary project, `onus workflow` accepts an approach with
// `Uses: prototype`, which it does only for a name in the index.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { APPROACHES, FILE, NAME, ROOT, approach, check, fail, fixture, plain, project, short, today } from "./lib.mjs";

const bare = (s) => plain(s.replace(/^\s*Uses:.*$/gm, "")).replace(/[.;:,]+$/, "");
const user = (uses) => `# Approach: choose-then-measure\n\n## When\n\nA choice that a number settles.\n\nUses: ${uses}\n\n## Steps\n\n1. Choose.\n2. Measure.\n\n## Proof\n\n- A check that fails while the number is not in the finding.\n\n## Do not\n\n- Do not guess: a guess is not a measure.\n\n## Source\n\nReal use.\n`;

check(() => {
  today();
  const index = join(ROOT, APPROACHES, "INDEX.md");
  if (!existsSync(index)) fixture(`${APPROACHES}/INDEX.md is missing`);
  const when = approach("When").parts.When;
  // A line is the line of an approach when the name is its first word.
  const rows = readFileSync(index, "utf8").split("\n").filter((r) => r.trim());
  const hits = rows.filter((r) => new RegExp(`^${NAME}([^\\w-]|$)`).test(plain(r)));
  if (hits.length !== 1) fail(`${APPROACHES}/INDEX.md has ${hits.length} lines that start with the name ${NAME}; wanted one`);
  if (!plain(hits[0]).includes(bare(when))) fail(`the INDEX.md line for ${NAME} does not hold its When ("${bare(when)}"): got "${hits[0].trim()}"`);

  const p = project();
  p.put(".onus/approaches/known.md", user("text-to-checks"));
  const known = p.onus("workflow", ".onus/approaches/known.md");
  if (known.code !== 0) fixture(`an approach with \`Uses: text-to-checks\` gave ${short(known)}, not exit 0`);
  p.put(".onus/approaches/choose.md", user(NAME));
  const r = p.onus("workflow", ".onus/approaches/choose.md");
  if (r.code !== 0) fail(`wanted exit 0 from \`onus workflow\` on an approach with \`Uses: ${NAME}\`, got ${short(r)}`);
  return `${APPROACHES}/INDEX.md has one line for ${NAME} with its When ("${bare(when)}"), and \`onus workflow\` accepts \`Uses: ${NAME}\` in a new project`;
});
