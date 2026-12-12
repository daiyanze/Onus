// level: structure
// The documents name no removed feature: README.md, README.zh-CN.md, docs/reference.md, AGENTS.md, CONTRIBUTING.md and
// each file of skills/. AGENTS.md names the two skills onus and lead, and no other skill.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, fail, read } from "./lib.mjs";
const RULES = [
  [/onus (examine|brief|tokens|run|spec|workflow|note)\b/, "a removed command"],
  [/--approach\b|--keep\b/, "a removed lock flag"],
  [/\/petition\b|\bskills\/(petition|spec)\b|`(petition|spec)`/, "a removed skill"],
  [/(?<!\.github\/)\bworkflows\/(feature|bugfix|examine|sprint|TEMPLATE)|approaches\//, "a removed workflow or approach file"],
  [/onus-lead\.mjs|token-audit|check-agent-files/, "a removed script"],
];
const walk = (d) => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const files = ["README.md", "README.zh-CN.md", "docs/reference.md", "AGENTS.md", "CONTRIBUTING.md", ...walk("skills")];
for (const f of files) {
  const text = read(f) ?? fail(`${f} is missing`);
  for (const [re, what] of RULES) {
    const m = re.exec(text);
    if (m) fail(`${f} names ${what}: "${m[0]}"`);
  }
}
const agents = read("AGENTS.md");
if (!/`onus`/.test(agents) || !/`lead`/.test(agents)) fail("AGENTS.md does not name the skills `onus` and `lead`");
console.log(`${files.length} documents name no removed command, flag, skill, workflow, approach or script; AGENTS.md names the skills onus and lead.`);
