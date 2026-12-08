// Shared by the checks of bench-cut. Read-only on the repository: each
// command a check starts gets TMPDIR and HOME in the check's own temporary
// folder, which is removed at the end. A step that is not the thing under
// test is a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
if (!existsSync(join(ROOT, "bench/run.mjs"))) { console.log("fixture error: bench/run.mjs is missing (run the check from the root of the repository)"); process.exit(2); }

/** What the request removes: each path is a folder or a file of the old method. */
export const REMOVED_PATHS = [
  "bench/legacy", "bench/review", "bench/fixture", "bench/fixture-rules", "bench/patches",
  "bench/themes/t0", "bench/themes/t1", "bench/themes/rules",
  "bench/graders/cp1.mjs", "bench/graders/cp2.mjs", "bench/prompts/cp1.md", "bench/prompts/cp2.md",
  "bench/test/review.test.mjs", "bench/test/onus-test/hidden/t0",
];
/** The checkpoints and the themes that the request removes. */
export const REMOVED_NAMES = ["cp1", "cp2-buggy", "cp2-clean", "t0", "t1"];
/** Words that say a thing is gone, or was there at an earlier time. */
export const GONE = /\bremoved?\b|\bno longer\b|\bnot .{0,30}any ?more\b|\bgone\b|\bretired\b|\bdeleted\b|\bwas (?:cut|in|at|under)\b|\bwere (?:cut|in|at|under)\b|\bcut (?:from|out)\b|\buntil\b|\bgit history\b|\bdoes not (?:have|hold|run|take)\b|\bnot in the bench\b/i;

class Missing extends Error {}
class Fixture extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

let ownDir = null;
/** The check's own temporary folder (real path), removed at exit. */
export function own() {
  if (!ownDir) {
    ownDir = realpathSync(mkdtempSync(join(tmpdir(), "bench-cut-")));
    for (const d of ["tmp", "home"]) mkdirSync(join(ownDir, d));
    process.on("exit", () => rmSync(ownDir, { recursive: true, force: true }));
  }
  return ownDir;
}
export function sub(name) {
  const d = join(own(), name);
  mkdirSync(d, { recursive: true });
  return d;
}

/** Runs a command from the root, with TMPDIR and HOME in the check's folder and a git identity. */
export function sh(cmd, args, opts = {}) {
  const d = own();
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("CLAUDE_") && !k.startsWith("NODE_TEST"))),
    TMPDIR: join(d, "tmp"), HOME: join(d, "home"),
    GIT_AUTHOR_NAME: "check", GIT_AUTHOR_EMAIL: "check@example.invalid", GIT_COMMITTER_NAME: "check", GIT_COMMITTER_EMAIL: "check@example.invalid",
    ...(opts.env ?? {}),
  };
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, cwd: ROOT, timeout: 100_000, ...opts, env });
  if (r.error && r.error.code === "ENOENT") fixture(`${cmd} is not installed`);
  if (r.error && r.error.code === "ETIMEDOUT") fixture(`${cmd} ${args.slice(0, 3).join(" ")} did not end in ${(opts.timeout ?? 100_000) / 1000} s`);
  r.all = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
  return r;
}
/** `node bench/run.mjs <args>`. */
export const bench = (args, opts) => sh(process.execPath, ["bench/run.mjs", ...args], opts);

/** The trials a dry run prints: the header line, the arm and the prompt of each. */
export function dryBlocks(stdout) {
  return (stdout ?? "").split(/^== /m).slice(1).map((b) => {
    const header = b.split("\n")[0].trim();
    const arm = (header.split(/\s+/)[1] ?? "").replace(/-\d.*$/, "");
    return { header, arm, checkpoint: header.split(/\s+/)[2] ?? null, prompt: (b.split("--- prompt\n")[1] ?? "").trim() };
  });
}
/** The line of a message that says why: the first `Error:` line, else the last line. */
export function why(r) {
  const ls = r.all.trim().split("\n");
  return (ls.find((l) => /^\w*Error: /.test(l)) ?? ls.at(-1) ?? "").trim().slice(0, 240);
}

export const sha256 = (data) => createHash("sha256").update(data).digest("hex");
/** Each file under `rel` (sorted), as paths from the root. */
export function walk(rel) {
  const p = join(ROOT, rel);
  if (!existsSync(p)) return [];
  if (!statSync(p).isDirectory()) return [rel];
  return readdirSync(p).sort().flatMap((n) => walk(`${rel}/${n}`));
}
/** sha256 over each file under `rel`: its path, a zero byte, its bytes, a zero byte. */
export function folderHash(rel) {
  const h = createHash("sha256");
  const files = walk(rel);
  for (const f of files) { h.update(f); h.update("\0"); h.update(readFileSync(join(ROOT, f))); h.update("\0"); }
  return { hash: h.digest("hex"), files: files.length };
}
export const read = (rel) => {
  if (!existsSync(join(ROOT, rel))) fixture(`${rel} is missing`);
  return readFileSync(join(ROOT, rel), "utf8");
};

/** The paths of REMOVED_PATHS that are still there. */
export const stillThere = () => REMOVED_PATHS.filter((p) => existsSync(join(ROOT, p)));
/**
 * A check of a thing that stays holds before the work too. So it first asks
 * that the cut is in: until then it fails, and says so.
 */
export function cutIsIn(what) {
  const there = stillThere();
  if (there.length) fail(`the cut is not in (${there.slice(0, 3).join(", ")}${there.length > 3 ? ` and ${there.length - 3} more` : ""} still there), so nothing shows yet that ${what} through it`);
}

/** The tests of a `node --test` TAP output: name and ok, top level only. */
export function tapTests(out) {
  return [...out.matchAll(/^(ok|not ok) \d+ - (.*?)(?: # (SKIP|TODO).*)?$/gm)].map((m) => ({ name: m[2].trim(), ok: m[1] === "ok", skip: m[3] === "SKIP" }));
}

/** Runs the check: prints one line, exit 0 (proved), 1 (not met) or 2 (fixture error). */
export async function check(fn) {
  try {
    console.log(`ok: ${await fn()}`);
    process.exitCode = 0;
  } catch (e) {
    if (e instanceof Missing) { console.log(`not met: ${e.message}`); process.exitCode = 1; }
    else if (e instanceof Fixture) { console.log(`fixture error: ${e.message}`); process.exitCode = 2; }
    else { console.log(`fixture error: ${e?.stack ?? e}`); process.exitCode = 2; }
  }
}
