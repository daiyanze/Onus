// Criterion: README.md names each shipped workflow. The shipped workflows
// are the .md files of skills/onus/workflows/, without TEMPLATE.md. A name
// counts when it is a word of its own: `examine` in "cross-examine" does
// not count; the name in a path such as "workflows/feature.md" does.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { EN, ROOT, fail, fixture, ok, read } from "./lib.mjs";

const dir = "skills/onus/workflows";
if (!existsSync(join(ROOT, dir))) fixture(`${dir} is missing`);
const names = readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(".md") && f !== "TEMPLATE.md").map((f) => f.slice(0, -3)).sort();
for (const n of ["bugfix", "examine", "feature", "sprint"]) if (!names.includes(n)) fixture(`${dir}/${n}.md is missing`);

const text = read(EN);
// A word: no letter, digit or hyphen on each side ("cross-examine" is not "examine").
const missing = names.filter((n) => !new RegExp(`(?<![\\w-])${n}(?![\\w-])`).test(text));
if (missing.length) fail(`${EN} does not name the shipped workflow${missing.length > 1 ? "s" : ""} ${missing.map((n) => `\`${n}\``).join(", ")} (each file of ${dir}/ except TEMPLATE.md)`);
ok(`${EN} names each of the ${names.length} shipped workflows of ${dir}/: ${names.join(", ")}`);
