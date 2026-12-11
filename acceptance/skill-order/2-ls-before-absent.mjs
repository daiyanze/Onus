// level: surface
// Before step 1 the skill tells the lead to run `ls scripts/onus.mjs` before it says the file is absent: a paragraph
// there holds the code span `ls scripts/onus.mjs` and a word for absent or missing. That command, copied from the
// skill, is run from a temporary project root laid out as the plugin install lays it out, and must exit 0 and print
// scripts/onus.mjs.
import { join } from "node:path";
import { before1, fail, paras, readSkill, sh, spans, workspace } from "./lib.mjs";

const ws = workspace();
const ps = paras(before1(readSkill(join(ws, ".claude"))));
const p = ps.find((x) => spans(x).some((s) => /^ls (\.\/)?scripts\/onus\.mjs$/.test(s)));
if (!p) fail("before step 1 the skill does not give `ls scripts/onus.mjs` to run before the lead says scripts/onus.mjs is absent");
if (!/\b(absent|missing|not there|not (in|found|present)|no such|does not exist|doesn't exist|is not)\b/i.test(p)) fail(`the paragraph with \`ls scripts/onus.mjs\` does not say it comes before saying the file is absent: ${p}`);
const line = spans(p).find((s) => /^ls (\.\/)?scripts\/onus\.mjs$/.test(s));
const r = sh(line, ws);
if (r.status !== 0 || !/scripts\/onus\.mjs/.test(r.stdout)) fail(`\`${line}\` from the project root gave exit ${r.status}: ${`${r.stdout}${r.stderr}`.trim()}`);
console.log("Before step 1 the skill has the lead run `ls scripts/onus.mjs` before it says the file is absent, and it finds the file at a plugin-installed project root.");
