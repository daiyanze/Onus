// (replaces 9-docs.mjs: any count of helper skills.) The README helper skills table, the AGENTS.md list of skills and
// step 8 (Deliver) of the onus skill name ship; README and AGENTS.md count the helper skills in a word.
import { readFileSync } from "node:fs";
/** Stop with exit 1 and one line. */
const fail = (line) => { console.log(line); process.exit(1); };

const readme = readFileSync("README.md", "utf8");
const table = /## Helper skills\n([\s\S]*?)\n## /.exec(readme)?.[1] ?? fail("no Helper skills section in the README");
if (!table.split("\n").some((l) => /^\| `\/?(onus:)?ship` \|/.test(l))) fail("the README helper skills table has no row for ship");
const agents = readFileSync("AGENTS.md", "utf8");
const what = /## What this is\n([\s\S]*?)\n## /.exec(agents)?.[1] ?? fail("no What this is section in AGENTS.md");
if (!/`ship`/.test(what)) fail("the list of skills in AGENTS.md does not name ship");
for (const [name, t] of [["README.md", readme], ["AGENTS.md", agents]]) if (!/\b[a-z]+ helper skills/.test(t.replace(/\s+/g, " "))) fail(`${name} does not count the helper skills`);
const skill = readFileSync("skills/onus/SKILL.md", "utf8");
const step = /\n8\. \*\*Deliver\.\*\*[\s\S]*?(?=\n## )/.exec(skill)?.[0] ?? fail("no step 8 (Deliver) in the onus skill");
if (!/`ship`/.test(step)) fail("step 8 (Deliver) of the onus skill does not name ship");
console.log("The README helper skills, the AGENTS.md skill list and the onus skill's step 8 name ship, and the helper skills are counted.");
