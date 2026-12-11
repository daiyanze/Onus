// level: test
// Each new rule has a test: the test files under scripts/ that differ from the base have at least 2 tests more than
// the base (a change merged from the base is not tamper; the sprint's own deletion stays tamper), the lines they
// add hold a merge (`merge`), and they pass when node runs those files alone (not the whole test command). The
// limits: scripts/onus.mjs has 360 lines or fewer, no new skill, no new dependency.
// The base is fixed in history: the parent of the first commit that adds acceptance/base-tamper/LOCK.json (the plan
// commit); before the lock is committed, HEAD.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail, fixture } from "./lib.mjs";

const git = (...a) => { const r = spawnSync("git", a, { cwd: ROOT, encoding: "utf8" }); return r.status === 0 ? r.stdout : null; };
const plan = (git("log", "--diff-filter=A", "--format=%H", "--", "acceptance/base-tamper/LOCK.json") ?? "").trim().split("\n").filter(Boolean).pop();
const BASE = plan ? `${plan}^` : "HEAD";
const count = (src) => (src.match(/(^|[^\w.])test\s*\(/gm) ?? []).length;

check(() => {
  if (git("rev-parse", "--verify", `${BASE}^{commit}`) === null) fixture(`the base ${BASE} is not in this clone`);
  const lines = readFileSync(join(ROOT, "scripts", "onus.mjs"), "utf8").replace(/\n$/, "").split("\n").length;
  if (lines > 360) fail(`scripts/onus.mjs has ${lines} lines: 360 at most`);
  const skills = (list) => new Set(list.split("\n").filter(Boolean).map((p) => p.split("/")[1]));
  const before = skills(git("ls-tree", "-r", "--name-only", BASE, "skills/") ?? fixture("git ls-tree failed"));
  const added = readdirSync(join(ROOT, "skills"), { withFileTypes: true }).filter((d) => d.isDirectory() && !before.has(d.name)).map((d) => d.name);
  if (added.length) fail(`new skill: ${added.join(", ")}`);
  const deps = (p) => Object.keys({ ...p.dependencies, ...p.devDependencies, ...p.optionalDependencies, ...p.peerDependencies });
  const had = deps(JSON.parse(git("show", `${BASE}:package.json`) ?? fixture("no package.json at the base")));
  const newDeps = deps(JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))).filter((d) => !had.includes(d));
  if (newDeps.length) fail(`new dependency: ${newDeps.join(", ")}`);
  const changed = readdirSync(join(ROOT, "scripts")).filter((f) => f.endsWith(".test.mjs")).map((f) => `scripts/${f}`)
    .filter((f) => git("show", `${BASE}:${f}`) !== readFileSync(join(ROOT, f), "utf8"));
  if (!changed.length) fail(`no test file under scripts/ differs from ${BASE}`);
  const src = changed.map((f) => readFileSync(join(ROOT, f), "utf8"));
  const n = src.reduce((t, s) => t + count(s), 0);
  const base = changed.reduce((t, f) => t + count(git("show", `${BASE}:${f}`) ?? ""), 0);
  if (n < base + 2) fail(`${changed.join(", ")}: ${n} tests, ${base} at the base; the new rules (a change from the base is not tamper, the sprint's own deletion is) need at least ${base + 2}`);
  const newLines = changed.flatMap((f, i) => { const had = new Set((git("show", `${BASE}:${f}`) ?? "").split("\n")); return src[i].split("\n").filter((l) => !had.has(l)); });
  if (!newLines.some((l) => /merge/.test(l))) fail(`${changed.join(", ")} add no line with a merge: no new test makes a change come from the base`);
  const r = spawnSync(process.execPath, ["--test", ...changed], { cwd: ROOT, encoding: "utf8" });
  if (r.status !== 0) fail(`node --test ${changed.join(" ")} exits ${r.status}: ${(r.stdout + r.stderr).split("\n").filter((l) => /^not ok|# fail/.test(l.trim())).join("; ")}`);
  return `${changed.join(", ")}: ${n} tests (base ${base}), all pass; scripts/onus.mjs ${lines} lines; no new skill, no new dependency`;
});
