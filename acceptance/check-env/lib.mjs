// Helpers of the checks of check-env: a fixture repository with a folder lib/ and a sprint s1 that the check fills.
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
export const ROOT = process.cwd();
export const fail = (m) => { console.log(`not met: ${m}`); process.exit(1); };
export const fixtureError = (m) => { console.log(`fixture error: ${m}`); process.exit(2); };
export const read = (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : null);
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_") && k !== "APP_MODE" && k !== "LIB_DIR"));
export const last = (text) => text.trim().split("\n").slice(-4).join(" | ");
/** A repository on a branch `work` with lib/.keep and app.txt; `put`, `commit`, `onus`, `done`. */
export function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "check-env-"));
  const sh = (cmd, ...a) => { const r = spawnSync(cmd, a, { cwd: dir, encoding: "utf8", env: ENV }); return { exit: r.status, all: `${r.stdout}${r.stderr}` }; };
  const git = (...a) => { const r = sh("git", ...a); if (r.exit !== 0) fixtureError(`git ${a.join(" ")}: ${r.all}`); };
  const put = (file, text) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text); };
  const commit = (m) => { git("add", "-A"); git("commit", "-q", "-m", m); };
  const onus = (...a) => sh("node", join(ROOT, "scripts/onus.mjs"), ...a);
  git("init", "-q", "-b", "main"); git("config", "user.email", "t@example.com"); git("config", "user.name", "t"); git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing\n"); put("lib/.keep", ""); commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  return { dir, put, commit, onus, done: () => rmSync(dir, { recursive: true, force: true }) };
}
/** Locks s1, makes the plan commit, does `work`, verifies, commits the evidence, runs the gate. Returns the first step that fails, or null. */
export function flow(f, work) {
  const l = f.onus("lock", "s1", "--no-tests");
  if (l.exit !== 0) return `onus lock s1 ended with exit ${l.exit}: ${last(l.all)}`;
  f.commit("plan: s1");
  work(); f.commit("work");
  const v = f.onus("verify", "s1", "--base", "main");
  if (v.exit !== 0) return `onus verify s1 ended with exit ${v.exit}: ${last(v.all)}`;
  f.commit("evidence");
  const c = f.onus("ci", "--base", "main");
  if (c.exit !== 0) return `onus ci ended with exit ${c.exit}: ${last(c.all)}`;
  return null;
}
