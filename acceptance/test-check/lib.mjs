// Helpers of the checks of test-check: a fixture repository with app.mjs (greet gives "nothing"), a test file
// test/app.test.mjs that wants "hello", and a sprint s1 that the check fills.
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
export const ROOT = process.cwd();
export const fail = (m) => { console.log(`not met: ${m}`); process.exit(1); };
export const fixtureError = (m) => { console.log(`fixture error: ${m}`); process.exit(2); };
export const read = (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : null);
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_") && !k.startsWith("NODE_TEST")));
export const last = (text) => text.trim().split("\n").slice(-4).join(" | ");
/** The test file: greet must give `word`. */
export const TEST = "test/app.test.mjs";
export const testText = (word = "hello") => `import test from "node:test";\nimport assert from "node:assert/strict";\nimport { greet } from "../app.mjs";\ntest("greet says ${word}", () => assert.equal(greet(), "${word}"));\n`;
/** A check that runs the test file; `head`: its first lines (the level, and the test line or none). */
export const runsTest = (head) => `${head}\nimport { spawnSync } from "node:child_process";\nconst r = spawnSync("node", ["--test", "${TEST}"], { encoding: "utf8" });\nif (r.status !== 0) { console.log("the test of greet fails"); process.exit(1); }\nconsole.log("The test of greet passes.");\n`;
/** The same in a shell check. */
export const runsTestSh = (head) => `${head}\nnode --test ${TEST} > /dev/null 2>&1 || { echo "the test of greet fails"; exit 1; }\necho "The test of greet passes."\n`;
/** A check with no test line: it reads what greet gives. */
export const PLAIN = `// level: surface\nimport { greet } from "../../app.mjs";\nif (greet() !== "hello") { console.log("greet does not say hello"); process.exit(1); }\nconsole.log("greet says hello.");\n`;
export const appText = (word) => `export const greet = () => "${word}";\n`;
/** A repository on a branch `work` with app.mjs; `put`, `remove`, `commit`, `onus`, `has`, `done`. */
export function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "test-check-"));
  const sh = (cmd, ...a) => { const r = spawnSync(cmd, a, { cwd: dir, encoding: "utf8", env: ENV }); return { exit: r.status, all: `${r.stdout}${r.stderr}` }; };
  const git = (...a) => { const r = sh("git", ...a); if (r.exit !== 0) fixtureError(`git ${a.join(" ")}: ${r.all}`); };
  const put = (file, text) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text); };
  const commit = (m) => { git("add", "-A"); git("commit", "-q", "-m", m); };
  const onus = (...a) => sh("node", join(ROOT, "scripts/onus.mjs"), ...a);
  git("init", "-q", "-b", "main"); git("config", "user.email", "t@example.com"); git("config", "user.name", "t"); git("config", "commit.gpgsign", "false");
  put("app.mjs", appText("nothing")); commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1: greet says hello.\n");
  return { dir, put, commit, onus, remove: (file) => rmSync(join(dir, file), { force: true }), has: (file) => existsSync(join(dir, file)), done: () => rmSync(dir, { recursive: true, force: true }) };
}
/** The test command of the fixture's lock. */
export const TESTS = ["--tests", "node --test test/*.test.mjs"];
/** Locks s1 and makes the plan commit (the test file is in it, when it is there). Returns the fault, or null. */
export function plan(f) {
  const l = f.onus("lock", "s1", ...TESTS);
  if (l.exit !== 0 || !f.has("acceptance/s1/LOCK.json")) return `onus lock s1 ended with exit ${l.exit}: ${last(l.all)}`;
  f.commit("plan: s1");
  return null;
}
/** After the plan commit: does `work`, verifies, commits the evidence, runs the gate. Returns the first step that fails, or null. */
export function prove(f, work) {
  work(); f.commit("work");
  const v = f.onus("verify", "s1", "--base", "main");
  if (v.exit !== 0) return `onus verify s1 ended with exit ${v.exit}: ${last(v.all)}`;
  f.commit("evidence");
  const c = f.onus("ci", "--base", "main");
  if (c.exit !== 0) return `onus ci ended with exit ${c.exit}: ${last(c.all)}`;
  return null;
}
/** The fault of a run that must say tamper and name the test file: `verify` (exit 2) or `ci` (not 0). Null when it does. */
export function tamperFault(r, name, file = TEST) {
  const line = r.all.split("\n").find((l) => l.includes("tamper:") && l.includes(file));
  if (name === "verify" ? r.exit !== 2 : r.exit === 0) return `onus ${name} ended with exit ${r.exit}: ${last(r.all)}`;
  return line ? null : `onus ${name} has no tamper line that names ${file}: ${last(r.all)}`;
}
