// The README helper skills table has a row for auto; the README and AGENTS.md count the helper skills in a word, and
// that count, and the rows of the table, equal the skill folders other than onus. The AGENTS.md list of skills and the
// onus skill name auto.
import { readdirSync, readFileSync } from "node:fs";
/** Stop with exit 1 and one line. */
const fail = (line) => { console.log(line); process.exit(1); };

const readme = readFileSync("README.md", "utf8");
const table = /## Helper skills\n([\s\S]*?)\n## /.exec(readme)?.[1] ?? fail("no Helper skills section in the README");
if (!table.split("\n").some((l) => /^\| `\/?(onus:)?auto` \|/.test(l))) fail("the README helper skills table has no row for auto");
const agents = readFileSync("AGENTS.md", "utf8");
const what = /## What this is\n([\s\S]*?)\n## /.exec(agents)?.[1] ?? fail("no What this is section in AGENTS.md");
if (!/`auto`/.test(what)) fail("the list of skills in AGENTS.md does not name auto");
const helpers = readdirSync("skills", { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "onus").length;
const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
for (const [name, t] of [["README.md", readme], ["AGENTS.md", agents]]) {
  const word = /\b([a-z]+) helper skills/i.exec(t.replace(/\s+/g, " "))?.[1]?.toLowerCase() ?? fail(`${name} does not count the helper skills`);
  if (words.indexOf(word) !== helpers) fail(`${name} says ${word} helper skills; skills/ has ${helpers} other than onus`);
}
const rows = table.split("\n").filter((l) => /^\| `/.test(l)).length;
if (rows !== helpers) fail(`the README helper skills table has ${rows} rows; skills/ has ${helpers} other than onus`);
if (!/`auto`/.test(readFileSync("skills/onus/SKILL.md", "utf8"))) fail("the onus skill does not name auto");
console.log("The README helper skills table, the AGENTS.md skill list and the onus skill name auto.");
