// level: structure
// The step "Lock" of skills/onus/SKILL.md, the row of `onus lock` in docs/reference.md, README.md and
// README.zh-CN.md state `--confirm`; the step and the row state `--confirmed` too.
import { fail, read } from "./lib.mjs";
const skill = read("skills/onus/SKILL.md") ?? fail("skills/onus/SKILL.md is missing");
const step = /\*\*Lock\.\*\*[\s\S]*?(?=\n\d+\. \*\*)/.exec(skill)?.[0] ?? fail("skills/onus/SKILL.md has no step \"Lock\"");
const row = (read("docs/reference.md") ?? "").split("\n").find((l) => l.startsWith("| `onus lock <sprint>`")) ?? fail("docs/reference.md has no row for `onus lock <sprint>`");
for (const [name, text] of [["the step \"Lock\" of skills/onus/SKILL.md", step], ["the row of `onus lock` in docs/reference.md", row]]) {
  if (!/--confirm(?!ed)/.test(text)) fail(`${name} does not state \`--confirm\``);
  if (!text.includes("--confirmed")) fail(`${name} does not state \`--confirmed\``);
}
for (const file of ["README.md", "README.zh-CN.md"]) if (!/--confirm(?!ed)/.test(read(file) ?? "")) fail(`${file} does not state \`--confirm\``);
console.log("The step \"Lock\" of the core page and the row of `onus lock` in the reference state --confirm and --confirmed; the two READMEs state --confirm.");
