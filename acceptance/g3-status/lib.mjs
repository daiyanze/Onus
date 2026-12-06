// Shared by the checks of g3-status: fixture repositories in a temporary folder, driven through the CLI only
// (`onus lock`, `onus verify`, `onus status`). A step that is not the thing under test throws a fixture error (exit 2).
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CLI = join(ROOT, "scripts", "onus.mjs");
// No git variables, no ONUS_ROOT or ONUS_SPRINT of an outer run, no node:test context of an outer test run.
export const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_") && !k.startsWith("NODE_TEST")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** A temporary folder (its real path), removed when the check ends. */
export function tmp() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-g3s-")));
  dirs.push(dir);
  return dir;
}

/** A check that passes when the file `file` is there. */
const has = (file) => `test -f ${file} && echo "${file} is there"\n`;

/** The text of BLOCKED.md of the sprint b1. Each field has its own words, so a line can show which one it gives. */
export const BLOCKED = {
  criterion: "criterion 1, the b1 file",
  missing: "the vendor key for the b1 service",
  tried: "a local stub of the b1 service",
};

/**
 * A repository with these parts (each request has its own check and its own work file):
 * - `old`: a request of an earlier sprint, locked, verified and merged into `main` (branch onus/old stays).
 * - `sprint/s1`, cut from `main`, with one commit of its own.
 * - r1: onus/r1 from sprint/s1, locked, verified, merged into sprint/s1 (state `merged`).
 * - r2: onus/r2 from sprint/s1. `r2: "verified"`: locked, work, evidence (pass) committed, not merged.
 *   `r2: "locked"`: the plan commit only (the sprint stopped after this lock).
 * - r3 (with `r3`): onus/r3 from sprint/s1, the plan commit only (state `locked`).
 * - r4 (with `r4`): onus/r4 from sprint/s1, REQUEST.md and a check committed, no lock (state `not locked`).
 * - b1: onus/b1 from `main` (not a request of sprint/s1): locked, a work commit, BLOCKED.md, verify gives
 *   `blocked`, the evidence committed.
 * At the end, sprint/s1 is checked out and the work tree is clean.
 */
export function sprintRepo({ old = true, r2 = "verified", r3 = true, r4 = true } = {}) {
  const root = tmp();
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: ENV });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const run = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`.trim() };
  };
  const ok = (...args) => {
    const r = run(...args);
    if (r.code !== 0) fixture(`onus ${args.join(" ")} gave exit ${r.code}: ${r.all.split("\n").slice(-4).join(" | ")}`);
    return r;
  };
  const plan = (sprint) => {
    put(`acceptance/${sprint}/REQUEST.md`, `Make ${sprint}.txt.\n`);
    put(`acceptance/${sprint}/1-file.sh`, has(`${sprint}.txt`));
    ok("lock", sprint, "--no-tests");
    commit(`${sprint}: plan commit`, "acceptance");
  };
  const work = (sprint, base) => {
    put(`${sprint}.txt`, `${sprint}\n`);
    commit(`${sprint}: work`);
    ok("verify", sprint, "--base", base);
    commit(`${sprint}: evidence`, "evidence");
  };
  const merge = (branch) => git("merge", "-q", "--no-ff", "-m", `Merge ${branch}`, branch);

  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("README.md", "fixture\n");
  commit("base");
  if (old) {
    git("checkout", "-q", "-b", "onus/old");
    plan("old");
    work("old", "main");
    git("checkout", "-q", "main");
    merge("onus/old");
  }
  git("checkout", "-q", "-b", "sprint/s1");
  put("sprint.txt", "sprint s1\n");
  commit("sprint s1: start");

  git("checkout", "-q", "-b", "onus/r1", "sprint/s1");
  plan("r1");
  work("r1", "sprint/s1");
  git("checkout", "-q", "sprint/s1");
  merge("onus/r1");

  git("checkout", "-q", "-b", "onus/r2", "sprint/s1");
  plan("r2");
  if (r2 === "verified") work("r2", "sprint/s1");

  if (r3) {
    git("checkout", "-q", "-b", "onus/r3", "sprint/s1");
    plan("r3");
  }
  if (r4) {
    git("checkout", "-q", "-b", "onus/r4", "sprint/s1");
    put("acceptance/r4/REQUEST.md", "Make r4.txt.\n");
    put("acceptance/r4/1-file.sh", has("r4.txt"));
    commit("r4: request and check, not locked", "acceptance");
  }

  git("checkout", "-q", "-b", "onus/b1", "main");
  plan("b1");
  put("b1-part.txt", "a part of b1\n");
  put("acceptance/b1/BLOCKED.md", `criterion: ${BLOCKED.criterion}\nmissing: ${BLOCKED.missing}\ntried: ${BLOCKED.tried}\n`);
  commit("b1: part of the work, blocked");
  const v = run("verify", "b1", "--base", "main");
  if (v.code !== 3) fixture(`onus verify b1 gave exit ${v.code}, wanted 3 (blocked): ${v.all.split("\n").slice(-3).join(" | ")}`);
  commit("b1: evidence", "evidence");

  git("checkout", "-q", "sprint/s1");
  if (git("status", "--porcelain")) fixture("the work tree of the fixture is not clean");
  return { root, git, run };
}

/** The lines of stdout, with no empty line. */
export const outLines = (r) => r.out.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim());

/** True when the line names the request `name` as a whole word (r1 is not r10, and not a part of a path like r1.txt). */
export const namesReq = (line, name) => new RegExp(`(^|[^\\w.-])${name}(?![\\w-]|\\.\\w)`).test(line);

/** The state words. "locked" alone is not "not locked". */
export const STATES = {
  "not locked": (l) => /\bnot locked\b/i.test(l),
  locked: (l) => /\blocked\b/i.test(l.replace(/\bnot locked\b/gi, "")),
  verified: (l) => /\bverified\b/i.test(l),
  merged: (l) => /\bmerged\b/i.test(l),
};
/** The state words a line gives. */
export const statesOf = (line) => Object.keys(STATES).filter((s) => STATES[s](line));

/** A hash of everything `onus status` could change: refs, HEAD, status, the work tree, and each file in .git but the index. */
export function snapshot(f) {
  const h = createHash("sha256");
  for (const args of [["rev-parse", "HEAD"], ["for-each-ref"], ["status", "--porcelain", "--ignored", "-uall"], ["worktree", "list", "--porcelain"], ["stash", "list"]]) h.update(`${args.join(" ")}\n${f.git(...args)}\n`);
  const walk = (dir) => {
    for (const e of readdirSync(join(f.root, dir), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = dir ? `${dir}/${e.name}` : e.name;
      if (rel === ".git/index") continue;
      if (e.isDirectory()) walk(rel);
      else h.update(`${rel}\n`).update(readFileSync(join(f.root, rel)));
    }
  };
  walk("");
  return h.digest("hex");
}

/** Run a check: one line on stdout when it proved something, else what is missing. */
export function check(body) {
  try {
    console.log(body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}
