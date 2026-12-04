// Shared by the checks of b249-symlink. Each check makes its own symbolic
// link to a real temporary directory (resolved with realpath, so the test
// does not depend on macOS /var), runs a script through the link and through
// the real path, and compares. A step that does not depend on the fix ends as
// a fixture error (exit 2); the bug ends as "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
/** The reported symptom, in the failing output of a check that shows the bug. */
export const SYMPTOM = "no output, exit 0";
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const broken = (message) => { throw new Fixture(message); };

/** A real temporary directory (no link in its path). */
export function realTemp(prefix = "onus-b249-") {
  const d = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  dirs.push(d);
  return d;
}

/** A symbolic link, in a fresh real temporary directory, that points at `target`. Returns the path of the link. */
export function linkTo(target, name = "link") {
  const at = join(realTemp(), name);
  symlinkSync(target, at, "dir");
  if (realpathSync(at) === at) broken(`the link ${at} resolves to itself`);
  return at;
}

export function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", env, timeout: 600_000, ...opts });
  return { code: r.status, out: r.stdout ?? "", err: r.stderr ?? "", signal: r.signal };
}

/** One line on what a run did: the symptom words when it printed nothing and exited 0. */
export function shown(r) {
  if (r.code === 0 && !r.out.trim() && !r.err.trim()) return SYMPTOM;
  const text = (r.out + r.err).trim().split("\n").slice(-3).join(" | ");
  return `exit ${r.code}${r.signal ? ` (${r.signal})` : ""}, output: ${text ? JSON.stringify(text.slice(0, 300)) : "none"}`;
}

/** Runs `fn`; prints its line and exits 0, or prints the reason and exits 1 (not met) or 2 (fixture error). */
export function check(fn) {
  try {
    console.log(fn());
    process.exit(0);
  } catch (e) {
    if (e instanceof Missing) { console.log(`FAIL: ${e.message}`); process.exit(1); }
    console.log(`fixture error: ${e instanceof Fixture ? e.message : e.stack}`);
    process.exit(2);
  }
}
