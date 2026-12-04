// skills/spec/SKILL.md: 60 lines at most, frontmatter with the name spec and
// a description, the three states and the 10 areas named (each area by a key
// word), and the check script of package.json passes with it. A text check.
// `npm run check` passes today without the skill, so it has no check of its
// own: it is a step here that must stay true once the skill is there. With
// no node_modules/yaml only the frontmatter is read, and a note says so.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.ONUS_ROOT || process.cwd();
const rel = "skills/spec/SKILL.md";
const fail = (m) => { console.error(`not met: ${m}`); process.exit(1); };
if (!existsSync(join(root, rel))) fail(`${rel} is missing`);
const text = readFileSync(join(root, rel), "utf8");
const count = text.trimEnd().split("\n").length;
if (count > 60) fail(`${rel} has ${count} lines; 60 at most`);
const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
if (!fm) fail(`${rel} has no frontmatter`);
if (!/^name:[ \t]*["']?spec["']?[ \t]*$/m.test(fm[1])) fail(`${rel}: the frontmatter needs \`name: spec\``);
if (!/^description:[ \t]*(\S|[>|][+-]?[ \t]*\r?\n[ \t]+\S)/m.test(fm[1])) fail(`${rel}: the frontmatter needs a description`);
const body = text.slice(fm[0].length).replace(/\s+/g, " ");
const needs = {
  "the state `decided`": /\bdecided\b/i,
  "the state `left to the model`": /left to the model/i,
  "the state `later`": /\blater\b/i,
  "area: users and scenes": /\busers?\b|\bscenes?\b/i,
  "area: scope and non-goals": /\bscope\b|non-?goals?/i,
  "area: data and state": /\bdata\b/i,
  "area: outside services": /\bservices?\b/i,
  "area: surface": /\bsurface\b|\binterface\b|\bUI\b|\bAPI\b|\bCLI\b/i,
  "area: failure and edge cases": /\bfail\w*|\bedge\b|\berrors?\b/i,
  "area: security and permissions": /\bsecurity\b|\bpermissions?\b/i,
  "area: speed and size": /\bspeed\b|\bsize\b|\bperformance\b|\bscale\b/i,
  "area: deploy and run": /\bdeploy\w*/i,
  "area: actions that cannot be undone": /\bundone\b|\bundo\b|irreversible|cannot be reversed|destructive/i,
};
const missing = Object.entries(needs).filter(([, re]) => !re.test(body)).map(([k]) => k);
if (missing.length) fail(`${rel} does not name: ${missing.join("; ")}`);
let gate;
if (existsSync(join(root, "node_modules", "yaml"))) {
  const script = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts.check;
  const r = spawnSync("sh", ["-c", script], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) fail(`the check script (\`${script}\`) gave exit ${r.status} with ${rel} present\n${r.stdout}${r.stderr}`);
  gate = "the check script of package.json (`npm run check`) passes with it";
} else {
  console.log("note: node_modules/yaml is missing, so the check script was not run; only the frontmatter was read here");
  gate = "its frontmatter was read here (no node_modules)";
}
console.log(`ok: ${rel} has ${count} lines (60 at most), the name spec and a description, names the three states and the 10 areas, and ${gate}`);
