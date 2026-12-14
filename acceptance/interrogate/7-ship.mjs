// The ship skill runs the interrogate skill after onus verify passes and before the PR and the merge, unless it is skipped.
import { read, flat, need } from "./doc.mjs";

const FILE = "skills/ship/SKILL.md";
const text = read(FILE);
const at = text.search(/skills\/interrogate\/SKILL\.md/);
if (at < 0) { console.log(`${FILE} does not name skills/interrogate/SKILL.md`); process.exit(1); }
const pr = text.search(/\n## 3\. The PR/), merge = text.search(/\n## 5\. Merge/);
if (pr < 0 || merge < 0 || at > pr) { console.log(`${FILE} runs interrogate after the PR step, not before it`); process.exit(1); }
need(FILE, flat(text), "that a skipped interrogate is allowed", /interrogate[^.]*skip|skip[^.]*interrogate/i);
const n = text.trimEnd().split("\n").length;
if (n > 100) { console.log(`${FILE} has ${n} lines; about 100 is the limit`); process.exit(1); }
console.log("The ship skill runs interrogate after verify passes and before the PR, unless skipped.");
