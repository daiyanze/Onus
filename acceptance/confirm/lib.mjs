// Helpers of the checks of confirm: a fixture repository with app.mjs (greet gives "nothing") and a sprint s1 with
// two checks and a COVERAGE.md. The check locks, confirms or not, commits, works and verifies.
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
export const appText = (word) => `export const greet = () => "${word}";\n`;
/** The sentence of the first check: the first comment line after its level line. */
export const SENTENCE = "The command greet says hello.";
/** The first check, a surface check; `word`: the word that it prints when it fails (another word gives another lock id). */
export const first = (word = "greet does not say hello") => `// level: surface\n// ${SENTENCE}\nimport { greet } from "../../app.mjs";\nif (greet() !== "hello") { console.log("${word}"); process.exit(1); }\nconsole.log("greet says hello.");\n`;
/** The second check, a structure check. */
export const SECOND = `// level: structure\n// The file app.mjs has the word hello.\nimport { readFileSync } from "node:fs";\nif (!readFileSync("app.mjs", "utf8").includes("hello")) { console.log("app.mjs has no hello"); process.exit(1); }\nconsole.log("app.mjs has the word hello.");\n`;
/** The line of COVERAGE.md of the fixture. */
export const OPEN = "- not covered: The colour of the greeting.";
export const CONFIRMED = "acceptance/s1/CONFIRMED.md";
/** A repository on a branch `work` with app.mjs and the sprint s1, not locked; `put`, `get`, `remove`, `commit`, `onus`, `has`, `done`. */
export function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "confirm-"));
  const sh = (cmd, ...a) => { const r = spawnSync(cmd, a, { cwd: dir, encoding: "utf8", env: ENV }); return { exit: r.status, out: r.stdout, all: `${r.stdout}${r.stderr}` }; };
  const git = (...a) => { const r = sh("git", ...a); if (r.exit !== 0) fixtureError(`git ${a.join(" ")}: ${r.all}`); return r.out; };
  const put = (file, text) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text); };
  const commit = (m) => { git("add", "-A"); git("commit", "-q", "-m", m); };
  const onus = (...a) => sh("node", join(ROOT, "scripts/onus.mjs"), ...a);
  git("init", "-q", "-b", "main"); git("config", "user.email", "t@example.com"); git("config", "user.name", "t"); git("config", "commit.gpgsign", "false");
  put("app.mjs", appText("nothing")); commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1: greet says hello.\n");
  put("acceptance/s1/1-greet.mjs", first());
  put("acceptance/s1/2-file.mjs", SECOND);
  put("acceptance/s1/COVERAGE.md", `${OPEN}\n`);
  const has = (file) => existsSync(join(dir, file));
  return { dir, put, commit, onus, git, has, get: (file) => (has(file) ? readFileSync(join(dir, file), "utf8") : null), remove: (file) => rmSync(join(dir, file), { force: true }), done: () => rmSync(dir, { recursive: true, force: true }) };
}
/** Locks s1 with `flags` (`--confirm` or none). Returns { fault, out, id }: the fault or null, the output, the id of the lock. */
export function lock(f, ...flags) {
  const l = f.onus("lock", "s1", "--no-tests", ...flags);
  if (l.exit !== 0 || !f.has("acceptance/s1/LOCK.json")) return { fault: `onus lock s1 --no-tests ${flags.join(" ")} ended with exit ${l.exit}: ${last(l.all)}` };
  return { fault: null, out: l.out, id: /lock ([0-9a-f]+)/.exec(l.out)?.[1] ?? null };
}
/** After the plan commit: the work, in a commit. */
export const work = (f) => { f.put("app.mjs", appText("hello")); f.commit("work"); };
/** `onus verify s1 --base main`, then the evidence in a commit and `onus ci --base main`. Returns the first step that fails, or null. */
export function prove(f) {
  const v = f.onus("verify", "s1", "--base", "main");
  if (v.exit !== 0) return `onus verify s1 ended with exit ${v.exit}: ${last(v.all)}`;
  f.commit("evidence");
  const c = f.onus("ci", "--base", "main");
  if (c.exit !== 0) return `onus ci ended with exit ${c.exit}: ${last(c.all)}`;
  return null;
}
/** The fault of a run that must say tamper for a confirmation that is not there: `verify` (exit 2) or `ci` (not 0), with a `tamper:` line about the confirmation. Null when it does. */
export function tamperFault(r, name) {
  if (name === "verify" ? r.exit !== 2 : r.exit === 0) return `onus ${name} ended with exit ${r.exit}, not with tamper: ${last(r.all)}`;
  return r.all.split("\n").some((l) => l.includes("tamper:") && /confirm/i.test(l)) ? null : `onus ${name} has no tamper line about the confirmation: ${last(r.all)}`;
}
