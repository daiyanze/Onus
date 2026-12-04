// Shared by the checks of a3-room. A step that holds before the work ends as
// a fixture error (exit 2); the thing under test ends as a failure (exit 1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CORE = "scripts/onus.mjs";
export const MORE = "scripts/onus-more.mjs";
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
/** The work is not there. */
export const fail = (message) => { throw new Missing(message); };
/** Something that held before the work does not hold. */
export const broken = (message) => { throw new Fixture(message); };

export const has = (rel) => existsSync(join(ROOT, rel));
export const read = (rel) => (has(rel) ? readFileSync(join(ROOT, rel), "utf8") : broken(`no ${rel}`));

/** A temporary directory, removed when the check ends. */
export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-a3-"));
  dirs.push(dir);
  return dir;
}

/** Run a program; the result has the exit code and the lines of stdout. */
export function sh(cwd, cmd, ...args) {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", env, timeout: 60_000 });
  const out = (r.stdout ?? "").trimEnd().split("\n");
  return { code: r.status, out, last: out[out.length - 1], err: (r.stderr ?? "").trim().split("\n").slice(-3).join(" | ") };
}

/** A git repository with one commit, to run the command in. */
export function repo() {
  const root = tmp();
  for (const args of [["init", "-q", "-b", "main"], ["config", "user.email", "t@example.com"], ["config", "user.name", "t"], ["config", "commit.gpgsign", "false"], ["commit", "-q", "--allow-empty", "-m", "base"]]) {
    const r = sh(root, "git", ...args);
    if (r.code !== 0) broken(`git ${args.join(" ")}: ${r.err}`);
  }
  return root;
}

/** Run the check: one line and exit 0, or the reason and exit 1 (the work) or 2 (the fixture). */
export async function check(body) {
  try {
    console.log(`ok: ${await body()}`);
  } catch (e) {
    if (e instanceof Missing) { console.log(`not yet: ${e.message}`); process.exitCode = 1; }
    else { console.log(`fixture error: ${e instanceof Fixture ? e.message : e.stack}`); process.exitCode = 2; }
  }
}
