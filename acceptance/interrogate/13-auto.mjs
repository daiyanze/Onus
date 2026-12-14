// The auto orchestrator has no interrogate step and no adversary, and the interrogate skill it would run is manual only.
import { read, fail, SKILL } from "./doc.mjs";

const FILE = "skills/auto/SKILL.md";
const text = read(FILE);
if (/interrogate|adversar/i.test(text)) fail(`${FILE} still names interrogate or an adversary`);
const fm = /^---\n([\s\S]*?)\n---\n/.exec(read(SKILL))?.[1] ?? fail(`${SKILL} has no frontmatter`);
if (!/^disable-model-invocation:\s*true$/m.test(fm)) fail(`${SKILL} is model-invocable: auto could start it`);
const n = text.trimEnd().split("\n").length;
if (n > 100) fail(`${FILE} has ${n} lines; about 100 is the limit`);
console.log("The auto skill has no interrogate step, and interrogate is manual only.");
