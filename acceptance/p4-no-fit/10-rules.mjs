// Criterion 9 and the rules for this work: each new rule in a script has a
// test in scripts/ (a scripts/*.test.mjs gives a lock a workflow, as
// `--workflow` or as the option `workflow:`; no test file does before the
// work), `npm test` passes, and it has at least 5 more passing tests than
// the 79 before the work: the lock has 2 new rules, verify has 2, and the
// tamper rule is 1. `npm run check` passes. scripts/onus.mjs has 360 lines
// at most, scripts/onus-more.mjs is not the file of before the work, and
// scripts/ has no new file that is not a test. No new skill (the skill
// folders are still onus, petition, spec, with 3 SKILL.md files). No new
// dependency (package.json lists the same dependencies as before).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, count, env, fail, fixture } from "./lib.mjs";

const BEFORE = 79;
const RULES = 5;
const MORE_BEFORE = "b26f3f60cedee083f2f4fff0dc8672b729669ce5d19088476f1518928054ae31";
const SCRIPTS = ["check-agent-files.mjs", "check-version.mjs", "onus-more.mjs", "onus.mjs"];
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
  const files = readdirSync(join(ROOT, "scripts")).sort();
  const tests = files.filter((f) => f.endsWith(".test.mjs")).map((f) => `scripts/${f}`);
  if (!tests.length) fixture("no scripts/*.test.mjs");

  const withFlow = tests.filter((f) => /--workflow\b|\bworkflow\s*:/.test(read(f)));
  if (!withFlow.length) fail("no scripts/*.test.mjs gives a lock a workflow (`--workflow`, or the option `workflow:`), so the new rules have no test");
  const all = run("npm", ["test"]);
  if (all.code !== 0) fail(`npm test failed: ${tail(all.text)}`);
  const pass = Number(/^# pass (\d+)$/m.exec(all.text)?.[1]);
  if (!(pass >= BEFORE + RULES)) fail(`npm test has ${pass} passing tests; there were ${BEFORE} before the work, and the ${RULES} new rules need ${BEFORE + RULES} at least`);
  const lint = run("npm", ["run", "check"]);
  if (lint.code !== 0) fail(`npm run check failed: ${tail(lint.text)}`);

  const main = count(read("scripts/onus.mjs"));
  if (main > 360) fail(`scripts/onus.mjs has ${main} lines; 360 at most`);
  if (createHash("sha256").update(readFileSync(join(ROOT, "scripts/onus-more.mjs"))).digest("hex") === MORE_BEFORE) fail("scripts/onus-more.mjs is the file of before the work: the new code goes there");
  const added = files.filter((f) => !f.endsWith(".test.mjs") && !SCRIPTS.includes(f));
  if (added.length) fail(`scripts/ has a new file that is not a test: ${added.join(", ")} (new code goes to scripts/onus-more.mjs)`);

  const skills = readdirSync(join(ROOT, "skills")).filter((d) => statSync(join(ROOT, "skills", d)).isDirectory()).sort();
  if (skills.join(" ") !== SKILLS.join(" ")) fail(`the skill folders are ${skills.join(", ")}; wanted ${SKILLS.join(", ")} (no new skill)`);
  const nested = readdirSync(join(ROOT, "skills"), { recursive: true }).filter((f) => /(^|\/)SKILL\.md$/.test(String(f))).length;
  if (nested !== SKILLS.length) fail(`skills/ holds ${nested} SKILL.md files; wanted ${SKILLS.length} (no new skill)`);

  const pkg = JSON.parse(read("package.json"));
  for (const [kind, want] of Object.entries(DEPS)) {
    const have = Object.keys(pkg[kind] ?? {}).sort();
    if (have.join(" ") !== want.join(" ")) fail(`package.json ${kind} is [${have.join(", ")}]; wanted [${want.join(", ")}] (no new dependency)`);
  }
  return `${withFlow.join(", ")} tests a lock with a workflow, npm test passes with ${pass} tests (${BEFORE} before), npm run check passes, scripts/onus.mjs has ${main} lines (360 at most), the new code is in onus-more.mjs, the skills are still ${SKILLS.join(", ")}, and package.json has no new dependency`;
});
