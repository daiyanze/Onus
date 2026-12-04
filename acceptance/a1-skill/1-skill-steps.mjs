// skills/onus/SKILL.md exists, is 80 lines at most, and names each step of the request.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const rel = "skills/onus/SKILL.md";
const path = join(process.env.ONUS_ROOT ?? process.cwd(), rel);
const fail = (m) => { console.error(`FAIL: ${m}`); process.exit(1); };
if (!existsSync(path)) fail(`${rel} is missing`);
const text = readFileSync(path, "utf8");
const count = text.trimEnd().split("\n").length;
if (count > 80) fail(`${rel} has ${count} lines; 80 at most`);
const needs = {
  "a subagent writes the checks": /sub-?agent/i,
  "the subagent has no writer context": /context/i,
  "the checks": /\bchecks?\b/i,
  "the command `onus lock`": /onus(\.mjs)? lock\b/,
  "the plan commit": /\bcommit/i,
  "the writer builds": /\bwriter\b/i,
  "the command `onus verify`": /onus(\.mjs)? verify\b/,
  "the evidence": /\bevidence\b/i,
  "the PR": /\bPR\b|pull request/i,
};
const missing = Object.entries(needs).filter(([, re]) => !re.test(text)).map(([k]) => k);
if (missing.length) fail(`${rel} does not name: ${missing.join("; ")}`);
console.log(`ok: ${rel} has ${count} lines (80 at most) and names the subagent, onus lock, the plan commit, the writer, onus verify, and the evidence in the PR`);
