// `npm run check` passes with the new skill. With node_modules, both commands
// of the `check` script are run as written. Without it (no YAML parser), the
// version check is run and the frontmatter of skills/onus/SKILL.md is checked
// here by the same rules for name and description, and a note says so.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const root = process.env.ONUS_ROOT ?? process.cwd();
const rel = "skills/onus/SKILL.md";
const fail = (m) => { console.error(`FAIL: ${m}`); process.exit(1); };
if (!existsSync(join(root, rel))) fail(`${rel} is missing: there is no new skill to check`);
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: root, encoding: "utf8", shell: cmd !== "node" });
  if (r.status !== 0) fail(`\`${cmd} ${args.join(" ")}\` exit ${r.status}\n${r.stdout}${r.stderr}`);
};
if (existsSync(join(root, "node_modules", "yaml"))) {
  const script = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts.check;
  run("sh", ["-c", script]);
  console.log(`ok: the check script passes with ${rel} present: ${script}`);
} else {
  run("node", ["scripts/check-version.mjs"]);
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(join(root, rel), "utf8"));
  if (!fm) fail(`${rel} has no frontmatter`);
  const keys = fm[1].split("\n").map((l) => /^([A-Za-z0-9_-]+):/.exec(l)?.[1]).filter(Boolean);
  const twice = keys.filter((k, i) => keys.indexOf(k) !== i);
  if (twice.length) fail(`${rel} repeats the key ${twice[0]}`);
  const name = /^name:[ \t]*["']?([^"'\n]*?)["']?[ \t]*$/m.exec(fm[1])?.[1];
  if (name !== "onus") fail(`${rel}: name is ${JSON.stringify(name)}, the folder is onus`);
  const at = fm[1].search(/^description:/m);
  const desc = at < 0 ? "" : fm[1].slice(at).replace(/^description:[ \t]*[>|]?[+-]?/, "").split(/\n(?=[A-Za-z0-9_-]+:)/)[0].trim();
  if (!desc) fail(`${rel}: description is missing or empty`);
  if (desc.length > 1024) fail(`${rel}: description is over 1024 characters`);
  console.log("note: node_modules is missing, so check-agent-files.mjs (needs the yaml package) was not run");
  console.log(`ok: scripts/check-version.mjs passes, and ${rel} has frontmatter with name onus and a description of ${desc.length} characters`);
}
