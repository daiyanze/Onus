// level: structure
// The page of the core, the page of the lead and the reference state the test line of a check.
import { fail, read } from "./lib.mjs";
for (const file of ["skills/onus/SKILL.md", "skills/lead/SKILL.md", "docs/reference.md"]) {
  const text = read(file);
  if (text === null) fail(`${file} is missing`);
  if (!text.includes("// test: ")) fail(`${file} does not state \`// test: <path>\``);
}
console.log("skills/onus/SKILL.md, skills/lead/SKILL.md and docs/reference.md state `// test: <path>`.");
