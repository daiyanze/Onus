// Criterion 8, the rules for this work, with the approach in the tree:
// `npm run check` and `npm test` pass; scripts/onus.mjs has 360 lines at
// most; no new skill (the skill folders are still onus, petition, spec,
// with 3 SKILL.md files, and root-cause is a file of the skill onus); no
// new dependency (package.json lists the same ones as before the work).
import { spawnSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { FILE, ROOT, approach, check, env, fail, fixture, lines, read } from "./lib.mjs";

const SKILLS = ["onus", "petition", "spec"];
const DEPS = { dependencies: [], devDependencies: ["markdown-it", "yaml"], peerDependencies: [], optionalDependencies: [] };
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8", env, timeout: 300_000 });
  return { code: r.status ?? r.signal, text: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};
const tail = (t) => t.trim().split("\n").slice(-4).join(" | ");

check(() => {
  for (const f of ["package.json", "scripts/onus.mjs"]) if (read(f) === null) fixture(`${f} is missing`);
  approach(); // The rules hold for the tree with the work in it: no approach file, not met.

  const lint = run("npm", ["run", "check"]);
  if (lint.code !== 0) fail(`npm run check failed: ${tail(lint.text)}`);
  const all = run("npm", ["test"]);
  if (all.code !== 0) fail(`npm test failed: ${tail(all.text)}`);
  const pass = /^# pass (\d+)$/m.exec(all.text)?.[1] ?? "?";

  const main = lines(read("scripts/onus.mjs"));
  if (main > 360) fail(`scripts/onus.mjs has ${main} lines; 360 at most`);

  const skills = readdirSync(join(ROOT, "skills")).filter((d) => statSync(join(ROOT, "skills", d)).isDirectory()).sort();
  if (skills.join(" ") !== SKILLS.join(" ")) fail(`the skill folders are ${skills.join(", ")}; wanted ${SKILLS.join(", ")} (no new skill)`);
  const nested = readdirSync(join(ROOT, "skills"), { recursive: true }).filter((f) => /(^|\/)SKILL\.md$/.test(String(f))).length;
  if (nested !== SKILLS.length) fail(`skills/ holds ${nested} SKILL.md files; wanted ${SKILLS.length} (no new skill)`);

  const pkg = JSON.parse(read("package.json"));
  for (const [kind, want] of Object.entries(DEPS)) {
    const have = Object.keys(pkg[kind] ?? {}).sort();
    if (have.join(" ") !== want.join(" ")) fail(`package.json ${kind} is [${have.join(", ")}]; wanted [${want.join(", ")}] (no new dependency)`);
  }
  return `with ${FILE} in the tree: npm run check passes, npm test passes (${pass} tests), scripts/onus.mjs has ${main} lines (360 at most), the skills are still ${SKILLS.join(", ")}, and package.json has no new dependency`;
});
