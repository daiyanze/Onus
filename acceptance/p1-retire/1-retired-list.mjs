// Criterion: acceptance/RETIRED.md has one line for each retired check,
// `- <path of the check>: <reason>`, and it holds acceptance/plan-r8/1-revision-8.mjs.
// Folded in, as limits that hold before the work (so they can have no check of
// their own): no locked file changes in this work (no locked file differs from
// the merge base with the sprint branch), and `npm run check` passes.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { RETIRED, ROOT, TARGET, fail, fixture, ok, retired } from "./lib.mjs";

// No locked file changes in this work: no file that a LOCK.json lists at the
// base (and no such LOCK.json) differs from the base. The base is the merge
// base with the sprint branch (ONUS_BASE overrides), so a locked file that the
// owner changed on the base before this work does not count.
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 }).trim();
const tryGit = (...args) => { try { return git(...args); } catch { return null; } };
const ref = [process.env.ONUS_BASE, "origin/sprint/P1", "sprint/P1", "origin/main"].find((r) => r && tryGit("rev-parse", "--verify", "-q", `${r}^{commit}`));
if (!ref) fixture("no base: set ONUS_BASE, or fetch origin/sprint/P1");
const base = tryGit("merge-base", "HEAD", ref) ?? fixture(`no merge base of HEAD and ${ref}`);
const lockedSet = new Set();
for (const lockRel of git("ls-tree", "-r", "--name-only", base, "--", "acceptance").split("\n").filter((f) => /^acceptance\/[^/]+\/LOCK\.json$/.test(f))) {
  const dir = lockRel.slice(0, -"LOCK.json".length);
  lockedSet.add(lockRel);
  for (const file of Object.keys(JSON.parse(git("show", `${base}:${lockRel}`)).files ?? {})) lockedSet.add(dir + file);
}
if (!lockedSet.size) fixture(`no LOCK.json at the base ${base.slice(0, 7)}`);
const changed = git("diff", "--name-only", base, "--", "acceptance").split("\n").filter((f) => lockedSet.has(f));
if (changed.length) fail(`locked files differ from the base ${base.slice(0, 7)}: ${changed.join(", ")}`);
const locked = lockedSet.size;

const list = retired();
if (list === null) fail(`${RETIRED} is missing`);
if (!list.length) fail(`${RETIRED} has no line "- <path of the check>: <reason>"`);
const bad = list.filter((e) => !e.path).map((e) => JSON.stringify(e.line));
if (bad.length) fail(`lines not in the form "- <path of the check>: <reason>": ${bad.join(", ")}`);
for (const { path } of list) {
  const m = /^acceptance\/([^/]+)\/(\d[^/]*)$/.exec(path);
  if (!m) fail(`${path} is not the path of a check (acceptance/<sprint>/<n>-<name>)`);
  if (!existsSync(join(ROOT, path))) fail(`${path} is listed, but there is no such file`);
}
const paths = list.map((e) => e.path);
const twice = paths.filter((p, i) => paths.indexOf(p) !== i);
if (twice.length) fail(`listed more than once: ${twice.join(", ")}`);
if (!paths.includes(TARGET)) fail(`${RETIRED} does not hold ${TARGET}`);

try { execFileSync("npm", ["run", "check"], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" }); }
catch (e) { fail(`npm run check fails: ${`${e.stdout ?? ""}${e.stderr ?? ""}`.trim().split("\n").slice(-3).join(" | ")}`); }

ok(`${RETIRED} lists ${list.length} retired check(s) as "- <path>: <reason>", ${TARGET} among them; none of the ${locked} locked files differs from the base ${base.slice(0, 7)}; npm run check passes`);
