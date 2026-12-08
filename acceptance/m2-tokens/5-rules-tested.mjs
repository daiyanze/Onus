// level: test
// Each new rule of `onus tokens` has a test: a test file under scripts/ holds tests of the table with a row
// "Other subagents", it has at least 4 tests more than the 2 at the base, and it passes when node runs that
// file alone (not the whole test command). The limits stay true: scripts/onus.mjs has 360 lines or fewer,
// skills/ has no new skill and package.json no new dependency, from the base origin/sprint/M2.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, fail, fixture } from "./lib.mjs";

const BASE = "origin/sprint/M2";
const git = (...a) => { const r = spawnSync("git", a, { cwd: ROOT, encoding: "utf8" }); return r.status === 0 ? r.stdout : null; };
if (git("rev-parse", "--verify", `${BASE}^{commit}`) === null) fixture(`${BASE} is not in this clone`);

const lines = readFileSync(join(ROOT, "scripts", "onus.mjs"), "utf8").split("\n").length - 1;
if (lines > 360) fail(`scripts/onus.mjs has ${lines} lines: 360 at most`);
const skills = (list) => new Set(list.split("\n").filter(Boolean).map((f) => f.split("/")[1]));
const before = skills(git("ls-tree", "-r", "--name-only", BASE, "skills/") ?? fixture("git ls-tree failed"));
const now = skills(readdirSync(join(ROOT, "skills"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `skills/${d.name}`).join("\n"));
const added = [...now].filter((s) => !before.has(s));
if (added.length) fail(`new skill: ${added.join(", ")}`);
const deps = (pkg) => Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies, ...pkg.peerDependencies }).sort();
const depsBefore = deps(JSON.parse(git("show", `${BASE}:package.json`) ?? fixture("no package.json at the base")));
const newDeps = deps(JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))).filter((d) => !depsBefore.includes(d));
if (newDeps.length) fail(`new dependency: ${newDeps.join(", ")}`);

const tests = readdirSync(join(ROOT, "scripts")).filter((f) => f.endsWith(".test.mjs")).map((f) => join("scripts", f))
  .filter((f) => readFileSync(join(ROOT, f), "utf8").includes("Other subagents"));
if (!tests.length) fail('no test file under scripts/ tests the row "Other subagents" of onus tokens');
const count = (src) => (src.match(/(^|[^\w.])test\s*\(/gm) ?? []).length;
const baseCount = count(git("show", `${BASE}:scripts/onus-tokens.test.mjs`) ?? "");
const n = tests.reduce((t, f) => t + count(readFileSync(join(ROOT, f), "utf8")), 0);
if (n < baseCount + 4) fail(`${tests.join(", ")}: ${n} tests; the base has ${baseCount}, and the 4 new rules (raw and calls, Other subagents in the total, the rework line, the waits) need at least ${baseCount + 4}`);
const r = spawnSync(process.execPath, ["--test", ...tests], { cwd: ROOT, encoding: "utf8" });
if (r.status !== 0) fail(`node --test ${tests.join(" ")} exits ${r.status}: ${(r.stdout + r.stderr).split("\n").filter((l) => /^not ok|# fail/.test(l.trim())).join("; ")}`);
console.log(`${tests.join(", ")}: ${n} tests (base ${baseCount}) with the row "Other subagents", all pass; scripts/onus.mjs ${lines} lines; no new skill, no new dependency`);
