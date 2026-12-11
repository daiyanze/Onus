// level: structure
// docs/reference.md (the row of `onus lock`) and skills/onus/SKILL.md (the step of a wrong check) say that a check
// that passes can be replaced with --replace.
import { fail, read } from "./lib.mjs";
const row = (read("docs/reference.md") ?? "").split("\n").find((l) => l.startsWith("| `onus lock <sprint>`")) ?? fail("docs/reference.md has no row for `onus lock <sprint>`");
if (!/passes[^.|]*--replace|--replace[^.|]*passes/.test(row)) fail("the row of `onus lock` in docs/reference.md has no sentence with \"passes\" and `--replace`: a check that passes can be replaced");
const skill = read("skills/onus/SKILL.md") ?? "";
const step = /\*\*A wrong check\.\*\*[\s\S]*?(?=\n\d+\. \*\*)/.exec(skill)?.[0] ?? fail("skills/onus/SKILL.md has no step \"A wrong check\"");
if (!/passes/.test(step) || !/--replace/.test(step)) fail("the step \"A wrong check\" of skills/onus/SKILL.md does not say that a check that passes is replaced with --replace");
console.log("docs/reference.md and the page of the core say that a check that passes can be replaced with --replace.");
