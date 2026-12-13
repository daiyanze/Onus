// The README helper skills table and the AGENTS.md list of skills name interrogate, and both count seven helper skills.
import { read, flat, fail } from "./doc.mjs";

const readme = read("README.md");
const table = /## Helper skills\n([\s\S]*?)\n## /.exec(readme)?.[1] ?? fail("no Helper skills section in the README");
if (!table.split("\n").some((l) => /^\| `\/?(onus:)?interrogate` \|/.test(l))) fail("the README helper skills table has no row for interrogate");
const agents = read("AGENTS.md");
const what = /## What this is\n([\s\S]*?)\n## /.exec(agents)?.[1] ?? fail("no What this is section in AGENTS.md");
if (!/`interrogate`/.test(what)) fail("the list of skills in AGENTS.md does not name interrogate");
for (const [name, t] of [["README.md", readme], ["AGENTS.md", agents]]) if (!/seven helper skills/i.test(flat(t))) fail(`${name} does not count seven helper skills`);
console.log("The README table and the AGENTS.md list name interrogate, with seven helper skills.");
