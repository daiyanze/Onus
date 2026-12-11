// Helpers of the checks of split-more: a temp folder with copies of the scripts, and a temp git repository.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
export const ROOT = process.cwd();
export const fail = (m) => { console.log(`not met: ${m}`); process.exit(1); };
/** A temp folder with scripts/<files> copied, and an empty git repository beside it. `run(...args)` runs onus there. */
export function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), "split-more-"));
  mkdirSync(join(dir, "scripts")); mkdirSync(join(dir, "repo"));
  for (const f of files) { if (!existsSync(join(ROOT, "scripts", f))) fail(`no file scripts/${f}`); copyFileSync(join(ROOT, "scripts", f), join(dir, "scripts", f)); }
  const repo = join(dir, "repo");
  const sh = (cmd, ...a) => spawnSync(cmd, a, { cwd: repo, encoding: "utf8" });
  sh("git", "init", "-q"); sh("git", "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "first");
  const run = (...args) => { const r = sh("node", join(dir, "scripts", "onus.mjs"), ...args); return { exit: r.status, all: `${r.stdout}${r.stderr}` }; };
  return { run, clean: () => rmSync(dir, { recursive: true, force: true }) };
}
