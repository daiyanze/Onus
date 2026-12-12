// Helpers of the checks of slim-core: read a file of the repository, run the CLI, and a fixture repository.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
export const ROOT = process.cwd();
export const fail = (m) => { console.log(`not met: ${m}`); process.exit(1); };
export const fixtureError = (m) => { console.log(`fixture error: ${m}`); process.exit(2); };
export const read = (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : null);
export const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
export const sh = (cwd, cmd, ...a) => { const r = spawnSync(cmd, a, { cwd, encoding: "utf8", env: ENV, maxBuffer: 1 << 28 }); return { exit: r.status, out: r.stdout ?? "", all: `${r.stdout ?? ""}${r.stderr ?? ""}` }; };
export const onus = (cwd, ...a) => sh(cwd, "node", join(ROOT, "scripts/onus.mjs"), ...a);
/** A repository on a branch `work` with app.txt; `put`, `commit`, `done`. */
export function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "slim-core-"));
  const git = (...a) => { const r = sh(dir, "git", ...a); if (r.exit !== 0) fixtureError(`git ${a.join(" ")}: ${r.all}`); };
  const put = (file, text) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text); };
  const commit = (m) => { git("add", "-A"); git("commit", "-q", "-m", m); };
  git("init", "-q", "-b", "main"); git("config", "user.email", "t@example.com"); git("config", "user.name", "t"); git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing\n"); commit("base");
  git("checkout", "-q", "-b", "work");
  return { dir, put, commit, done: () => rmSync(dir, { recursive: true, force: true }) };
}
