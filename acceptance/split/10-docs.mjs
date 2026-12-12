// (replaces 8-docs.mjs: any count of helper skills.) The README helper skills table and count, the AGENTS.md list of skills, and step 2 or 4 of the onus skill name split, each in one line.
import { readFileSync } from "node:fs";
/** Stop with exit 1 and one line. */
const fail = (line) => { console.log(line); process.exit(1); };

const readme = readFileSync("README.md", "utf8");
const table = /## Helper skills\n([\s\S]*?)\n## /.exec(readme)?.[1] ?? fail("no Helper skills section in the README");
if (!table.split("\n").some((l) => /^\| `\/?(onus:)?split` \|/.test(l))) fail("the README helper skills table has no row for split");
const agents = readFileSync("AGENTS.md", "utf8");
const what = /## What this is\n([\s\S]*?)\n## /.exec(agents)?.[1] ?? fail("no What this is section in AGENTS.md");
if (!/`split`/.test(what)) fail("the list of skills in AGENTS.md does not name split");
for (const [name, t] of [["README.md", readme], ["AGENTS.md", agents]]) if (!/\b[a-z]+ helper skills/.test(t.replace(/\s+/g, " "))) fail(`${name} does not count the helper skills`);
const skill = readFileSync("skills/onus/SKILL.md", "utf8");
const steps = /\n2\. \*\*Checks\.\*\*[\s\S]*?(?=\n5\. )/.exec(skill)?.[0] ?? fail("no steps 2 to 4 in the onus skill");
if (!/`split`/.test(steps)) fail("steps 2 to 4 of the onus skill do not name split");
console.log("The README helper skills, the AGENTS.md skill list and the onus skill's steps 2 to 4 name split.");
