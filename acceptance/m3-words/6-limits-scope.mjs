// level: structure
// Criterion: the limits and the scope, over the span of the sprint (base: the parent of the first commit that adds
// acceptance/m3-words/LOCK.json; end: the last commit that touches evidence/m3-words.md, else HEAD with the working
// tree). The sprint changes each of the three skill files and nothing but them, acceptance/m3-words/ and evidence/
// (so no new skill, no new dependency). SKILL.md has 80 lines at most, writer.md 40, each skills/onus/workflows/*.md
// 40. The form check of the skills (`node scripts/check-agent-files.mjs --skills skills`, as `npm run check` runs it)
// exits 0.
import { spawnSync } from "node:child_process";
import { ROOT, SKILL, SPRINT, SPRINT_WF, WF_MAX, WRITER, fail, fixture, ok, read, span } from "./lib.mjs";

const s = span();
const sk = read(s, SKILL), wr = read(s, WRITER);
const wfs = s.list("skills/onus/workflows").filter((f) => /\.md$/.test(f));
for (const f of wfs) read(s, f, WF_MAX);
const files = [SKILL, WRITER, SPRINT_WF];
const changed = s.changed();
const untouched = files.filter((f) => !changed.includes(f));
if (untouched.length) fail(`the sprint (since ${s.base}) does not change ${untouched.join(", ")}`);
const other = changed.filter((f) => !files.includes(f) && !f.startsWith(`acceptance/${SPRINT}/`) && !f.startsWith("evidence/"));
if (other.length) fail(`the sprint changes files outside the three skill files, acceptance/${SPRINT}/ and evidence/: ${other.join(", ")}`);
const c = spawnSync("node", ["scripts/check-agent-files.mjs", "--skills", "skills"], { cwd: ROOT, encoding: "utf8" });
if (c.status !== 0 && c.status !== 1) fixture(`node scripts/check-agent-files.mjs --skills skills cannot run (exit ${c.status}): ${(c.stdout + c.stderr).trim()}`);
if (c.status !== 0) fail(`node scripts/check-agent-files.mjs --skills skills exits ${c.status}: ${(c.stdout + c.stderr).trim()}`);
ok(`The sprint changes only the three skill files, its acceptance folder and evidence; SKILL.md has ${sk.n} lines, writer.md ${wr.n}, the ${wfs.length} workflow files 40 or fewer each, and the skills pass the form check.`);
