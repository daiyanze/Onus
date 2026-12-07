// level: surface
// Criterion 13 (and "Do not change a script, a skill, a hook or a workflow"). The check runs the earlier locked
// checks that read a README, as CI runs them (`node <file>`, or sh, python3), and `npm run check`.
// - The new README is there: docs/reference.md is a file. Before that, no earlier check is made to fail.
// - The earlier checks that can see the change: each check file (a name that starts with a digit) of each other
//   folder of acceptance/ with a lock, whose text, or the code of a helper file of its folder that it imports,
//   names README.md or README.zh-CN.md at the root (not bench/README.md; in a helper, not a comment and not a
//   fixture's own README). The check runs each one that is not on acceptance/RETIRED.md at the base (308dcd3).
// - Each one that fails now is on acceptance/RETIRED.md, as "- <path>: <reason>", with a reason of 20 characters
//   or more. Each one that passes is not on it. No other new line is on it, and each line of the base is still
//   there, word for word.
// - No file of scripts/, skills/, hooks/ or .github/workflows/ differs from the base, and none is new.
// - `npm run check` passes.
// It does not run `npm test` (40 seconds; `onus verify` runs it and writes "Project tests" in the evidence), or
// the other locked checks (9 minutes; they read no README, and the step "Each locked check of each sprint still
// passes" of CI runs each one). A check of this sprint (11) proves in docs/reference.md the facts of the retired
// checks that still hold: the setup, the commands, the runtime rows, the workflows.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { BASE, REF, ROOT, exists, fail, fixture, ok, read, readBase } from "./lib.mjs";

if (!exists(REF)) fail(`the new README is not there (${REF} is missing): no earlier locked check is made to fail yet, and acceptance/RETIRED.md has no line for this request`);

const RETIRED = "acceptance/RETIRED.md";
const SELF = "readme-entry";
const entries = (text) => new Map(text.split("\n").map((l) => l.match(/^- (acceptance\/[^:\s]+):\s*(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]));
const before = entries(readBase(RETIRED)), now = entries(read(RETIRED));
const problems = [];
for (const [path, reason] of before) if (now.get(path) !== reason) problems.push(`${RETIRED} lost or changed its line for ${path}`);

// The earlier checks that read a README.
const README = /(?<![\w/.-])README(\.zh-CN)?\.md/;
// In a helper file, a comment and a fixture's own README (put("README.md", ...), { "README.md": ... }) do not count.
const code = (text) => text.replace(/^\s*(\/\/|\/?\*|#).*$/gm, "").replace(/put\(\s*["']README\.md["']/g, "").replace(/["']README\.md["']\s*:/g, "");
const names = (file, helper = false, seen = new Set()) => {
  if (seen.has(file) || !existsSync(join(ROOT, file))) return false;
  seen.add(file);
  const text = readFileSync(join(ROOT, file), "utf8");
  if (README.test(helper ? code(text) : text)) return true;
  return [...text.matchAll(/(?:from\s+|import\s*\(?\s*)["'](\.\/[^"']+)["']/g)].some((m) => names(join(dirname(file), m[1]).replace(/\\/g, "/"), true, seen));
};
const candidates = [];
for (const d of readdirSync(join(ROOT, "acceptance"), { withFileTypes: true })) {
  if (!d.isDirectory() || d.name === SELF || !exists(`acceptance/${d.name}/LOCK.json`)) continue;
  for (const f of readdirSync(join(ROOT, "acceptance", d.name)).sort()) {
    const path = `acceptance/${d.name}/${f}`;
    if (/^\d/.test(f) && /\.(mjs|sh|py)$/.test(f) && !before.has(path) && names(path)) candidates.push(path);
  }
}
if (candidates.length < 20) fixture(`only ${candidates.length} earlier checks read a README; 20 or more are there before this sprint`);

const runner = (f) => (f.endsWith(".mjs") ? ["node", [f]] : f.endsWith(".py") ? ["python3", [f]] : ["sh", [f]]);
const run = (f) => new Promise((done) => {
  const [cmd, args] = runner(f);
  const env = { ...process.env, ONUS_ROOT: ROOT };
  delete env.ONUS_PICTURES;
  const c = spawn(cmd, args, { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  c.stdout.on("data", (x) => { out += x; });
  c.stderr.on("data", (x) => { out += x; });
  const timer = setTimeout(() => c.kill("SIGKILL"), 40_000);
  c.on("error", () => { clearTimeout(timer); done({ f, code: -1, out: "cannot start" }); });
  c.on("close", (code) => { clearTimeout(timer); done({ f, code: code ?? -1, out: out.trim().split("\n").pop() || "" }); });
});
const results = [];
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => { while (next < candidates.length) results.push(await run(candidates[next++])); }));
const failing = results.filter((r) => r.code !== 0).map((r) => r.f).sort();

for (const f of failing) {
  if (!now.has(f)) problems.push(`${f} fails now and is not on ${RETIRED}`);
  else if (now.get(f).length < 20) problems.push(`${RETIRED} gives no reason for ${f}`);
}
const added = [...now.keys()].filter((p) => !before.has(p));
const other = added.filter((p) => !failing.includes(p));
for (const p of other) problems.push(`${RETIRED} lists ${p}, which ${candidates.includes(p) ? "passes" : existsSync(join(ROOT, p)) ? "reads no README" : "is not a file"}`);

// No script, skill, hook or workflow differs from the base.
const PATHS = ["scripts", "skills", "hooks", ".github/workflows"];
const git = (args) => spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
const diff = git(["diff", "--name-only", BASE, "--", ...PATHS]);
const fresh = git(["ls-files", "--others", "--exclude-standard", "--", ...PATHS]);
if (diff.status !== 0 || fresh.status !== 0) fixture(`git cannot compare with the base ${BASE.slice(0, 7)} (no git history?)`);
const changed = [...new Set(`${diff.stdout}\n${fresh.stdout}`.split("\n").map((l) => l.trim()).filter(Boolean))];
if (changed.length) problems.push(`${changed.length} file${changed.length > 1 ? "s" : ""} of a script, a skill, a hook or a workflow differ${changed.length > 1 ? "" : "s"} from the base: ${changed.slice(0, 4).join(", ")}`);

const check = spawnSync("npm", ["run", "check"], { cwd: ROOT, encoding: "utf8", timeout: 60_000 });
if (check.status !== 0) problems.push(`npm run check ends with exit ${check.status}: ${`${check.stdout}${check.stderr}`.trim().split("\n").pop()}`);

if (problems.length) fail(problems.slice(0, 8).join("; ") + (problems.length > 8 ? `; and ${problems.length - 8} more` : ""));
ok(`of the ${candidates.length} earlier locked checks that read a README, ${failing.length} fail with the new README and each is on ${RETIRED} with its reason (${added.length} new line${added.length === 1 ? "" : "s"}, no other); the other ${candidates.length - failing.length} pass; no script, skill, hook or workflow differs from the base; npm run check passes`);
