// Helpers for the a4-theme checks. Nothing here writes in the repository:
// every copy and workspace is in a temporary folder that the check removes.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const root = process.cwd();
export const THEME = "bench/themes/t1-hard";
export const theme = (...p) => join(root, THEME, ...p);

export function fail(msg) { console.log(`FAIL: ${msg}`); process.exit(1); }
export function fixture(msg) { console.log(`fixture error: ${msg}`); process.exit(2); }
export function pass(msg) { console.log(`ok: ${msg}`); process.exit(0); }

if (!existsSync(join(root, "bench/lib/workspace.mjs")) || !existsSync(join(root, "bench/run.mjs"))) {
  fixture("bench/lib/workspace.mjs or bench/run.mjs is missing (run the check from the root of the repository)");
}

export const isFile = (p) => existsSync(p) && statSync(p).isFile();
export const isDir = (p) => existsSync(p) && statSync(p).isDirectory();

const made = [];
/** A temporary folder that `cleanup()` removes. */
export function temp(prefix) {
  const d = mkdtempSync(join(tmpdir(), `a4-theme-${prefix}-`));
  made.push(d);
  return d;
}
export function cleanup(...more) {
  for (const d of [...made, ...more]) if (d) rmSync(d, { recursive: true, force: true });
}
/** Runs `body`, removes every temporary folder, then ends with the result. */
export async function check(body) {
  let msg;
  try {
    msg = await body();
  } catch (e) {
    cleanup();
    if (e instanceof Fail) fail(e.message);
    fixture(e.stack ?? String(e));
  }
  cleanup();
  pass(msg);
}
export class Fail extends Error {}
export function no(msg) { throw new Fail(msg); }

/** A copy of the seed of t1-hard in a temporary folder. */
export function seedCopy() {
  if (!isDir(theme("seed"))) no(`${THEME}/seed/ is missing`);
  const d = join(temp("seed"), "copy");
  cpSync(theme("seed"), d, { recursive: true });
  return d;
}

/** Every path under `dir` with the hash of its bytes: two equal snapshots mean nothing was added, removed or changed. */
export function snapshot(dir) {
  const out = {};
  const walk = (rel) => {
    for (const n of readdirSync(join(dir, rel)).sort()) {
      const r = rel ? `${rel}/${n}` : n;
      const st = statSync(join(dir, r));
      if (st.isDirectory()) { out[`${r}/`] = "dir"; walk(r); }
      else out[r] = createHash("sha256").update(readFileSync(join(dir, r))).digest("hex");
    }
  };
  walk("");
  return out;
}
export function changed(before, after) {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...keys].filter((k) => before[k] !== after[k]).sort();
}

/** The check files of the theme's acceptance folder: names that start with a digit. */
export function themeChecks() {
  const d = theme("acceptance");
  if (!isDir(d)) no(`${THEME}/acceptance/ is missing`);
  return readdirSync(d).filter((n) => /^\d/.test(n) && statSync(join(d, n)).isFile()).sort();
}

export function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...opts });
  if (r.error && r.error.code === "ENOENT") fixture(`${cmd} is not installed`);
  return r;
}
