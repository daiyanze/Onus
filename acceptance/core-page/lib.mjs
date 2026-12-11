// Helpers of the checks of core-page.
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
export const ROOT = process.cwd();
export const ONUS = join(ROOT, "scripts/onus.mjs");
export const fail = (m) => { console.log(`not met: ${m}`); process.exit(1); };
export const fixtureError = (m) => { console.log(`fixture error: ${m}`); process.exit(2); };
export const temp = () => mkdtempSync(join(tmpdir(), "core-page-"));
export const put = (dir, file, text) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text); };
export const sh = (dir, cmd, args, opts = {}) => { const r = spawnSync(cmd, args, { cwd: dir, encoding: "utf8", ...opts }); return { exit: r.status, all: `${r.stdout}${r.stderr}` }; };
export const clean = (dir) => rmSync(dir, { recursive: true, force: true });
export const read = (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : null);
/** A git repository on main with one commit. */
export function repo() {
  const dir = temp();
  const git = (...a) => { const r = sh(dir, "git", a); if (r.exit !== 0) fixtureError(`git ${a.join(" ")}: ${r.all}`); };
  git("init", "-q", "-b", "main"); git("config", "user.email", "t@example.com"); git("config", "user.name", "t"); git("config", "commit.gpgsign", "false");
  put(dir, "a.txt", "nothing\n"); git("add", "-A"); git("commit", "-q", "-m", "base");
  return { dir, git };
}
