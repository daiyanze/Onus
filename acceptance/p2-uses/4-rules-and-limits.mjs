// Criterion 4, the rules for this work: a test file in scripts/ builds an
// approach with a `Uses:` line, `npm test` passes, and it has more passing
// tests than the 52 before the work; `npm run check` passes;
// scripts/onus.mjs has 360 lines at most and does not name `Uses`, and
// scripts/onus-more.mjs does (the new code is there); no new skill (the
// skill folders are still onus, petition, spec, and no SKILL.md is under
// skills/onus/approaches); no new dependency (package.json lists the same
// dependencies as before the work).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, env, fail, fixture, lines } from "./lib.mjs";

const BEFORE = 52;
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

  const withUses = tests.filter((f) => /\bUses:/.test(read(f)));
  if (!withUses.length) fail("no scripts/*.test.mjs builds an approach with a `Uses:` line, so the new rules have no test");
  const all = run("npm", ["test"]);
  if (all.code !== 0) fail(`npm test failed: ${tail(all.text)}`);
  const pass = Number(/^# pass (\d+)$/m.exec(all.text)?.[1]);
  if (!(pass > BEFORE)) fail(`npm test has ${pass} passing tests; there were ${BEFORE} before the work, so no test was added`);
  const lint = run("npm", ["run", "check"]);
  if (lint.code !== 0) fail(`npm run check failed: ${tail(lint.text)}`);

  const main = lines(read("scripts/onus.mjs"));
  if (main > 360) fail(`scripts/onus.mjs has ${main} lines; 360 at most`);
  if (/\bUses\b/.test(read("scripts/onus.mjs"))) fail("scripts/onus.mjs names `Uses`: the new code goes to scripts/onus-more.mjs");
  if (!/\bUses\b/.test(read("scripts/onus-more.mjs"))) fail("scripts/onus-more.mjs has no code on `Uses`");

  const skills = readdirSync(join(ROOT, "skills")).filter((d) => statSync(join(ROOT, "skills", d)).isDirectory()).sort();
  if (skills.join(" ") !== SKILLS.join(" ")) fail(`the skill folders are ${skills.join(", ")}; wanted ${SKILLS.join(", ")} (no new skill)`);
  const nested = readdirSync(join(ROOT, "skills"), { recursive: true }).filter((f) => /(^|\/)SKILL\.md$/.test(String(f))).length;
  if (nested !== SKILLS.length) fail(`skills/ holds ${nested} SKILL.md files; wanted ${SKILLS.length} (no new skill)`);

  const pkg = JSON.parse(read("package.json"));
  for (const [kind, want] of Object.entries(DEPS)) {
    const have = Object.keys(pkg[kind] ?? {}).sort();
    if (have.join(" ") !== want.join(" ")) fail(`package.json ${kind} is [${have.join(", ")}]; wanted [${want.join(", ")}] (no new dependency)`);
  }
  return `${withUses.join(", ")} tests a \`Uses:\` line, npm test passes with ${pass} tests (${BEFORE} before), npm run check passes, scripts/onus.mjs has ${main} lines (360 at most) and the Uses code is in onus-more.mjs, the skills are still ${SKILLS.join(", ")}, and package.json has no new dependency`;
});
