// Criterion 6: skills/onus/approaches/INDEX.md has one line for the
// approach root-cause, with its name and the text of its `When`, and still
// one line for each other approach file. The script reads the line: in a
// temporary project, an approach of the project with the line
// `Uses: root-cause` is accepted by `onus workflow` (it refuses a name that
// is not in the index).
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { APPROACHES, FILE, NAME, ROOT, approach, check, fail, fixture, flat, project, read, short } from "./lib.mjs";

const OWN = (uses) => ["# Approach: own-way", "", `Uses: ${uses}`, "", "## When", "", "A request asks for the own thing.", "", "## Steps", "", "1. List each place.", "2. Change one place at a time.", "", "## Proof", "", "- A check that fails while the own thing is not done.", "", "## Do not", "", "- Do not change generated files: a script writes them.", "", "## Source", "", "Real use: sprint 12.", ""].join("\n");
const uses = (name) => {
  const p = project();
  p.put(".onus/approaches/own-way.md", OWN(name));
  p.put(".onus/approaches/INDEX.md", "# Approaches\n\n- `own-way`: a request asks for the own thing.\n");
  return p.onus("workflow", ".onus/approaches/own-way.md");
};
const word = (name) => new RegExp(`(^|[^\\w-])${name}([^\\w-]|$)`);
const bare = (s) => flat(s).replace(/[.;:,]+$/, "");

check(() => {
  const before = uses("text-to-checks");
  if (before.code !== 0) fixture(`an approach with \`Uses: text-to-checks\` gave ${short(before)}, not exit 0`);
  const none = uses("no-such-way");
  if (none.code === 0) fixture("an approach with `Uses: no-such-way` was accepted: the script does not read the index");

  const when = approach().parts.When;
  const rows = read(`${APPROACHES}/INDEX.md`).split("\n").filter((r) => r.trim());
  const names = readdirSync(join(ROOT, APPROACHES)).filter((f) => f.endsWith(".md") && !["INDEX.md", "TEMPLATE.md"].includes(f)).map((f) => f.slice(0, -3)).sort();
  for (const name of names) {
    const hits = rows.filter((r) => word(name).test(r));
    if (hits.length !== 1) fail(`INDEX.md has ${hits.length} lines that name the approach ${name}; wanted one`);
  }
  const line = rows.find((r) => word(NAME).test(r));
  if (!flat(line).includes(bare(when))) fail(`the INDEX.md line for ${NAME} does not hold the When of ${FILE} ("${when.trim().replace(/\s+/g, " ")}"): got "${line.trim()}"`);

  const r = uses(NAME);
  if (r.code !== 0) fail(`an approach of a project with \`Uses: ${NAME}\`: wanted exit 0 from \`onus workflow\`, got ${short(r)}`);
  return `${APPROACHES}/INDEX.md has one line for each of the ${names.length} approaches (${names.join(", ")}); the line for ${NAME} holds its name and its When ("${line.trim()}"), and \`onus workflow\` accepts \`Uses: ${NAME}\` from it`;
});
