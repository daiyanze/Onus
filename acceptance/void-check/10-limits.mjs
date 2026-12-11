// level: structure
// The limits, read from the work's base (the parent of the plan commit) to its end: a test file of scripts/ is
// changed or added and names --void; scripts/onus.mjs has 360 lines or fewer; no new skill; no new dependency; no
// protected path of AGENTS.md is changed; docs/reference.md names --void, --reason and --replace; a revision added
// to docs/plans/assurance-layer.md names the void; npm run check passes.
import { spawnSync } from "node:child_process";
import { ROOT, changedFiles, check, env, fail, fileAt, range } from "./lib.mjs";

const KINDS = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"];
const PROTECTED = [/^\.github\//, /^\.claude-plugin\//, /^package\.json$/, /^scripts\/check-agent-files\.mjs$/, /^scripts\/check-version\.mjs$/, /^bench\//, /^AGENTS\.md$/, /^CLAUDE\.md$/];

check(() => {
  const r = range();
  const changed = changedFiles(r);
  const tests = changed.filter((f) => /^scripts\/.*\.test\.mjs$/.test(f) && /--void\b/.test(fileAt(r.end, f) ?? "") && !/--void\b/.test(fileAt(r.base, f) ?? ""));
  if (!tests.length) fail("no test file of scripts/ is changed to test --void");
  const onus = fileAt(r.end, "scripts/onus.mjs") ?? fail("there is no scripts/onus.mjs");
  const count = onus.trimEnd().split("\n").length;
  if (count > 360) fail(`scripts/onus.mjs has ${count} lines, more than 360`);
  const deps = (t) => { const p = JSON.parse(t ?? "{}"); return new Set(KINDS.flatMap((k) => Object.keys(p[k] ?? {}))); };
  const before = deps(fileAt(r.base, "package.json"));
  const added = [...deps(fileAt(r.end, "package.json"))].filter((d) => !before.has(d));
  if (added.length) fail(`new dependencies: ${added.join(", ")}`);
  const skills = changed.filter((f) => /(^|\/)SKILL\.md$/.test(f) && fileAt(r.base, f) === null && fileAt(r.end, f) !== null);
  if (skills.length) fail(`a new skill: ${skills.join(", ")}`);
  const prot = changed.filter((f) => PROTECTED.some((p) => p.test(f)));
  if (prot.length) fail(`protected paths changed: ${prot.join(", ")}`);
  const ref = fileAt(r.end, "docs/reference.md") ?? "";
  for (const flag of ["--void", "--reason", "--replace"]) if (!ref.includes(flag)) fail(`docs/reference.md does not name ${flag}`);
  const was = fileAt(r.base, "docs/plans/assurance-layer.md") ?? "", now = fileAt(r.end, "docs/plans/assurance-layer.md") ?? "";
  const heads = (t) => t.split("\n").filter((l) => /^## Revision/.test(l));
  const fresh = now.startsWith(was.trimEnd()) ? now.slice(was.trimEnd().length) : now.split("\n").filter((l) => !was.includes(l)).join("\n");
  if (heads(now).length <= heads(was).length || !/\bvoid/i.test(fresh)) fail("docs/plans/assurance-layer.md has no new revision that names the void");
  const c = spawnSync("npm", ["run", "check", "--silent"], { cwd: ROOT, encoding: "utf8", env, timeout: 120_000 });
  if (c.status !== 0) fail(`npm run check gave exit ${c.status}: ${`${c.stdout}${c.stderr}`.trim().slice(-300)}`);
  return `Tests of --void in ${tests.join(", ")}; scripts/onus.mjs has ${count} lines; no new skill, dependency or protected change; the docs name the void; npm run check passes.`;
});
