// Criterion 5, the rules for this work: a passing test in scripts/*.test.mjs
// has "Reply" in its name (the new rules have a test), and the rest of
// `npm test` passes; `npm run check` passes; scripts/onus.mjs has 360 lines
// at most and scripts/onus-more.mjs holds the Reply code; no new skill (the
// skill folders are still onus, petition, spec); no new dependency
// (package.json lists the same ones as before the work).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, count, env, fail, fixture } from "./lib.mjs";

const SKILLS = ["onus", "petition", "spec"];
const DEPS = { dependencies: [], devDependencies: ["markdown-it", "yaml"], peerDependencies: [], optionalDependencies: [] };
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8", env, timeout: 300_000 });
  return { code: r.status ?? r.signal, text: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};
const tail = (t) => t.trim().split("\n").slice(-4).join(" | ");

check(() => {
  for (const f of ["package.json", "scripts/onus.mjs", "scripts/onus-more.mjs"]) if (!existsSync(join(ROOT, f))) fixture(`${f} is missing`);
  const tests = readdirSync(join(ROOT, "scripts")).filter((f) => f.endsWith(".test.mjs")).map((f) => `scripts/${f}`);
  if (!tests.length) fixture("no scripts/*.test.mjs");

  const named = run("node", ["--test", "--test-reporter=tap", "--test-name-pattern=[Rr]eply", ...tests]);
  const passed = (named.text.match(/^\s*ok \d+ - .*$/gm) ?? []).filter((l) => !/# SKIP/i.test(l) && /\breply\b/i.test(l));
  if (!passed.length) fail(`no passing test in scripts/*.test.mjs has "Reply" in its name (node --test --test-name-pattern=Reply: ${tail(named.text)})`);
  const all = run("npm", ["test"]);
  if (all.code !== 0) fail(`npm test failed: ${tail(all.text)}`);
  const lint = run("npm", ["run", "check"]);
  if (lint.code !== 0) fail(`npm run check failed: ${tail(lint.text)}`);

  const main = count(readFileSync(join(ROOT, "scripts/onus.mjs"), "utf8"));
  if (main > 360) fail(`scripts/onus.mjs has ${main} lines; 360 at most`);
  if (/\bReply\b/.test(readFileSync(join(ROOT, "scripts/onus.mjs"), "utf8"))) fail("scripts/onus.mjs holds Reply code; new code goes to scripts/onus-more.mjs");
  if (!/\bReply\b/.test(readFileSync(join(ROOT, "scripts/onus-more.mjs"), "utf8"))) fail("scripts/onus-more.mjs has no code on Reply");

  const skills = readdirSync(join(ROOT, "skills")).filter((d) => statSync(join(ROOT, "skills", d)).isDirectory()).sort();
  if (skills.join(" ") !== SKILLS.join(" ")) fail(`the skill folders are ${skills.join(", ")}; wanted ${SKILLS.join(", ")} (no new skill)`);
  const nested = readdirSync(join(ROOT, "skills/onus"), { recursive: true }).filter((f) => /(^|\/)SKILL\.md$/.test(String(f)));
  if (nested.length !== 1) fail(`skills/onus holds ${nested.length} SKILL.md files (${nested.join(", ")}); wanted 1 (no new skill)`);

  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  for (const [kind, want] of Object.entries(DEPS)) {
    const have = Object.keys(pkg[kind] ?? {}).sort();
    if (have.join(" ") !== want.join(" ")) fail(`package.json ${kind} is [${have.join(", ")}]; wanted [${want.join(", ")}] (no new dependency)`);
  }
  return `${passed.length} test(s) on Reply pass, npm test and npm run check pass, scripts/onus.mjs has ${main} lines (360 at most) and onus-more.mjs holds the Reply code, the skills are still ${SKILLS.join(", ")}, and package.json has no new dependency`;
});
