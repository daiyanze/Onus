// level: structure
// The work changes the core (a script of scripts/ that is not a test), scripts/onus.mjs has
// 360 lines or fewer, package.json has no new dependency, there is no new skill, and
// `npm run check` passes.
import { spawnSync } from "node:child_process";
import { ROOT, changedFiles, check, env, fail, fileAt, range } from "./lib.mjs";

const KINDS = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies", "bundleDependencies", "bundledDependencies"];

check(() => {
  const r = range();
  const changed = changedFiles(r);
  const core = changed.filter((f) => /^scripts\/onus[^/]*\.mjs$/.test(f) && !f.endsWith(".test.mjs"));
  if (!core.length) fail("the work changes no core script (scripts/onus*.mjs that is not a test)");
  const onus = fileAt(r.end, "scripts/onus.mjs");
  if (onus === null) fail("there is no scripts/onus.mjs");
  const count = onus.trimEnd().split("\n").length;
  if (count > 360) fail(`scripts/onus.mjs has ${count} lines, more than 360`);
  const deps = (text) => { const p = JSON.parse(text ?? "{}"); return new Set(KINDS.flatMap((k) => Object.keys(p[k] ?? {}))); };
  const before = deps(fileAt(r.base, "package.json"));
  const added = [...deps(fileAt(r.end, "package.json"))].filter((d) => !before.has(d));
  if (added.length) fail(`package.json has new dependencies: ${added.join(", ")}`);
  const skills = changed.filter((f) => /(^|\/)SKILL\.md$/.test(f) && fileAt(r.base, f) === null && fileAt(r.end, f) !== null);
  if (skills.length) fail(`the work adds a skill: ${skills.join(", ")}`);
  const c = spawnSync("npm", ["run", "check", "--silent"], { cwd: ROOT, encoding: "utf8", env, timeout: 120_000 });
  if (c.status !== 0) fail(`npm run check gave exit ${c.status}: ${`${c.stdout}${c.stderr}`.trim().slice(-300)}`);
  return `the work changes the core (${core.join(", ")}), scripts/onus.mjs has ${count} lines (360 at most), no new dependency, no new skill, and npm run check passes`;
});
