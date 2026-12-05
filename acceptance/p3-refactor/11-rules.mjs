// The rules for this work: a test file in scripts/ tests `keep` (the word
// is in no test file before the work), `npm test` passes, and it has more
// passing tests than the 62 before the work; `npm run check` passes;
// scripts/onus.mjs has 360 lines at most, and scripts/onus-more.mjs has
// code on `keep` (it has none before the work); no new skill (the skill
// folders are still onus, petition, spec, with 3 SKILL.md files); no new
// dependency (package.json lists the same dependencies as before).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, count, env, fail, fixture } from "./lib.mjs";

const BEFORE = 62;
const SKILLS = ["onus", "petition", "spec"];
const DEPS = { dependencies: [], devDependencies: ["markdown-it", "yaml"], peerDependencies: [], optionalDependencies: [] };
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8", env, timeout: 300_000 });
  return { code: r.status ?? r.signal, text: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};
const tail = (t) => t.trim().split("\n").slice(-4).join(" | ");

check(() => {
  for (const f of ["package.json", "scripts/onus.mjs", "scripts/onus-more.mjs"]) if (!existsSync(join(ROOT, f))) fixture(`${f} is missing`);
  const read = (f) => readFileSync(join(ROOT, f), "utf8");
  const tests = readdirSync(join(ROOT, "scripts")).filter((f) => f.endsWith(".test.mjs")).map((f) => `scripts/${f}`);
  if (!tests.length) fixture("no scripts/*.test.mjs");

  const withKeep = tests.filter((f) => /\bkeep\b/.test(read(f)));
  if (!withKeep.length) fail("no scripts/*.test.mjs has the word `keep`, so the new rules have no test");
  const all = run("npm", ["test"]);
  if (all.code !== 0) fail(`npm test failed: ${tail(all.text)}`);
  const pass = Number(/^# pass (\d+)$/m.exec(all.text)?.[1]);
  if (!(pass > BEFORE)) fail(`npm test has ${pass} passing tests; there were ${BEFORE} before the work, so no test was added`);
  const lint = run("npm", ["run", "check"]);
  if (lint.code !== 0) fail(`npm run check failed: ${tail(lint.text)}`);

  const main = count(read("scripts/onus.mjs"));
  if (main > 360) fail(`scripts/onus.mjs has ${main} lines; 360 at most`);
  if (!/\bkeep\b/.test(read("scripts/onus-more.mjs"))) fail("scripts/onus-more.mjs has no code on `keep`: the new code goes there");

  const skills = readdirSync(join(ROOT, "skills")).filter((d) => statSync(join(ROOT, "skills", d)).isDirectory()).sort();
  if (skills.join(" ") !== SKILLS.join(" ")) fail(`the skill folders are ${skills.join(", ")}; wanted ${SKILLS.join(", ")} (no new skill)`);
  const nested = readdirSync(join(ROOT, "skills"), { recursive: true }).filter((f) => /(^|\/)SKILL\.md$/.test(String(f))).length;
  if (nested !== SKILLS.length) fail(`skills/ holds ${nested} SKILL.md files; wanted ${SKILLS.length} (no new skill)`);

  const pkg = JSON.parse(read("package.json"));
  for (const [kind, want] of Object.entries(DEPS)) {
    const have = Object.keys(pkg[kind] ?? {}).sort();
    if (have.join(" ") !== want.join(" ")) fail(`package.json ${kind} is [${have.join(", ")}]; wanted [${want.join(", ")}] (no new dependency)`);
  }
  return `${withKeep.join(", ")} tests keep, npm test passes with ${pass} tests (${BEFORE} before), npm run check passes, scripts/onus.mjs has ${main} lines (360 at most) and onus-more.mjs has code on keep, the skills are still ${SKILLS.join(", ")}, and package.json has no new dependency`;
});
