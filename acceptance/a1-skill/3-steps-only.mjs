// The skill holds steps only: it is a numbered list of steps, and it does not
// write again a rule that `onus verify` holds (scripts/onus.mjs): the meaning
// of its exit codes, what counts as tamper, the fields of BLOCKED.md, the
// no-progress stop, the rule on deleted test files.
// Not seen: a verify rule told in other words, and prose that is not a step.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const rel = "skills/onus/SKILL.md";
const path = join(process.env.ONUS_ROOT ?? process.cwd(), rel);
const fail = (m) => { console.error(`FAIL: ${m}`); process.exit(1); };
if (!existsSync(path)) fail(`${rel} is missing`);
const body = readFileSync(path, "utf8").replace(/^---\n[\s\S]*?\n---\n/, "");
const steps = body.split("\n").filter((l) => /^(#{1,6}\s+(step\s+)?\d+\b|\s{0,3}\d+[.)]\s)/i.test(l)).length;
if (steps < 4) fail(`${rel} has ${steps} numbered steps (list items or headings); the skill is its steps, so 4 at least`);
const RESULT = "(pass|fail|tamper|blocked)";
const rules = {
  "what verify counts as tamper (the word 'tamper')": /\btamper/i,
  "the meaning of verify's exit codes": new RegExp(`\\b[0-3]\\s*(=|:|is|means|for|on)?\\s*${RESULT}\\b|\\b${RESULT}\\s*(=|:|is|\\()?\\s*[0-3]\\b|exit codes?\\b[^\\n]*\\b[1-3]\\b`, "i"),
  "the fields of BLOCKED.md": /criterion:[\s\S]*missing:[\s\S]*tried:/i,
  "the no-progress stop": /no[- ]progress/i,
  "the rule on deleted test files": /(delet|remov)\w*[^.\n]*\btest files?\b|\btest files?\b[^.\n]*(delet|remov)/i,
};
const again = Object.entries(rules).filter(([, re]) => re.test(body)).map(([k]) => k);
if (again.length) fail(`${rel} writes again a rule that onus verify holds: ${again.join("; ")}. Name the command; leave the rule to it.`);
console.log(`ok: ${rel} is ${steps} numbered steps and does not restate verify's exit codes, tamper rules, BLOCKED.md fields, no-progress stop or test-file rule`);
