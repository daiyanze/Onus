// Criterion 6: `skills/onus/approaches/INDEX.md` has one line for the
// approach: its name and its `When`. Proved: the index has one line that
// starts with - `refactor`: and its text after the name is the `When` part
// of refactor.md (the same words; letter case, line breaks and the last
// full stop are not compared), as it is for `text-to-checks`. And on the
// real surface: in a temporary project, `onus workflow` accepts an
// approach with `Uses: refactor`, which it does only for a name in an
// index, and still refuses a name that is in no index.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { FILE, INDEX, LOCAL, ROOT, check, fail, fixture, flat, part, project, shipped, short } from "./lib.mjs";

const words = (t) => flat(t).toLowerCase().replace(/[.\s]+$/, "");
const line = (index, name) => index.split("\n").filter((r) => r.startsWith(`- \`${name}\`:`));

check(() => {
  if (!existsSync(join(ROOT, INDEX))) fixture(`${INDEX} is missing`);
  const index = readFileSync(join(ROOT, INDEX), "utf8");
  if (line(index, "text-to-checks").length !== 1) fixture(`${INDEX} has no line for text-to-checks, as it had before this sprint`);
  const found = line(index, "refactor");
  if (found.length !== 1) fail(`${INDEX} has ${found.length} lines that start with - \`refactor\`:; wanted 1`);
  const said = words(found[0].slice("- `refactor`:".length));
  const when = words(part(shipped(), "When"));
  if (said !== when) fail(`the line of ${INDEX} is not the When of ${FILE}: the index says "${said}", When says "${when}"`);
  const top = (uses) => LOCAL.replace("# Approach: refactor\n", `# Approach: top\n\nUses: ${uses}\n`);
  const p = project({ ".onus/approaches/top.md": top("refactor"), ".onus/approaches/lost.md": top("ghost") }, { local: false });
  const lost = p.run("workflow", ".onus/approaches/lost.md");
  if (lost.code === 0) fixture(`onus workflow accepts \`Uses: ghost\`, a name in no index: ${short(lost)}`);
  const r = p.run("workflow", ".onus/approaches/top.md");
  if (r.code !== 0) fail(`wanted exit 0 from \`onus workflow\` on an approach with \`Uses: refactor\`, got ${short(r)}`);
  return `${INDEX} has one line for refactor, and it is the When of ${FILE} ("${said}"); onus workflow accepts \`Uses: refactor\` from a project (the name is in the index)`;
});
