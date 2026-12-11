// level: surface
// The onus command a lead copies from the skill works from the project root. In a temporary project laid out as the
// plugin install lays it out (skill in .claude/skills/onus, scripts in scripts/), the skill copy there is read: before
// step 1, the first code span that runs scripts/onus.mjs must be `node scripts/onus.mjs` (project root first, the
// exact command of the request), and its paragraph must name the project root before any plugin folder. That command
// plus `status` is then run from the project root and must exit 0 with onus's own output. Folded in: `npm run check`
// still passes.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, before1, env, fail, paras, readSkill, setup, sh, spans } from "./lib.mjs";
import { workspace } from "./lib.mjs";

const ws = workspace();
const text = before1(readSkill(join(ws, ".claude")));
const ps = paras(text);
const runs = (s) => /(^|[\s/"'])scripts\/onus\.mjs\b/.test(s) && /^node\b/.test(s);
const p = ps.find((x) => spans(x).some(runs));
if (!p) fail("before step 1 the skill gives no command that runs scripts/onus.mjs");
const first = spans(p).find(runs);
if (!/^node scripts\/onus\.mjs\b/.test(first)) fail(`before step 1 the skill's first onus command is \`${first}\`, not \`node scripts/onus.mjs\` at the project root`);
const rootAt = p.search(/\b(project|repository|repo) root\b|\broot of the (project|repository)\b/i);
if (rootAt < 0) fail(`the paragraph that gives \`node scripts/onus.mjs\` does not name the project root: ${p}`);
const pluginAt = p.search(/\bplugin\b/i);
if (pluginAt >= 0 && pluginAt < rootAt) fail("the paragraph that gives `node scripts/onus.mjs` names the plugin folder before the project root");

const cmd = "node scripts/onus.mjs";
const r = sh(`${cmd} status`, ws);
const out = `${r.stdout}${r.stderr}`.trim();
if (r.status !== 0) fail(`\`${cmd} status\` from the project root gave exit ${r.status}: ${out.split("\n")[0]}`);
if (/cannot find module|no such file|ENOENT/i.test(out) || !/^(next|onus)\b/m.test(out)) fail(`\`${cmd} status\` from the project root did not print onus's status: ${out.split("\n")[0]}`);

if (!existsSync(join(ROOT, "node_modules", "yaml"))) setup("node_modules/yaml is missing: run npm install, so that npm run check can run");
const script = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).scripts.check;
const c = spawnSync("sh", ["-c", script], { cwd: ROOT, env, encoding: "utf8" });
if (c.status !== 0) fail(`npm run check (\`${script}\`) gave exit ${c.status}: ${`${c.stdout}${c.stderr}`.trim().split("\n")[0]}`);
console.log("The skill gives `node scripts/onus.mjs` at the project root before step 1, it runs from a plugin-installed project root, and npm run check passes.");
