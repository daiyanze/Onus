// level: structure
// The page of the core and the reference state the two lines of a check.
import { fail, read } from "./lib.mjs";
for (const file of ["skills/onus/SKILL.md", "docs/reference.md"]) {
  const text = read(file);
  if (text === null) fail(`${file} is missing`);
  for (const form of ["// cwd: ", "// env: "]) if (!text.includes(form)) fail(`${file} does not state \`${form.trim()}\``);
  if (!text.includes("$ONUS_ROOT")) fail(`${file} does not state $ONUS_ROOT`);
}
console.log("skills/onus/SKILL.md and docs/reference.md state `// cwd:` and `// env:`.");
