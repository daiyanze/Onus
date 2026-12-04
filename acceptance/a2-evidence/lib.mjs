// Shared by the checks of a2-evidence: a temporary git repository with no
// .gitattributes and no .gitignore, driven through the CLI only. A step that
// needs only what `onus` does today throws a fixture error (exit 2); what the
// request asks for is "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
const CLI = join(ROOT, "scripts", "onus.mjs");
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const broken = (message) => { throw new Fixture(message); };

/** A temporary directory, removed when the check ends. */
export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-a2-"));
  dirs.push(dir);
  return dir;
}

// State of one machine may go to a home or state folder: give the command one that ends with the check.
const home = tmp();
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
Object.assign(env, { HOME: home, USERPROFILE: home, XDG_STATE_HOME: join(home, "state"), XDG_CACHE_HOME: join(home, "cache"), XDG_DATA_HOME: join(home, "data"), XDG_CONFIG_HOME: join(home, "config"), GIT_CONFIG_NOSYSTEM: "1" });

/** A check of a fixture sprint: it passes when `file` holds the word. */
export const says = (file, word) => `grep -q ${word} ${file} && echo "${file} says ${word}"\n`;

/** A repository with one commit on `main`, checked out. */
export function repo() {
  const root = tmp();
  const sh = (cmd, args, more = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: { ...env, ...more } });
  /** A git command that must work. */
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr || r.stdout}`);
    return r.stdout.trimEnd();
  };
  /** A git command whose exit code is the answer. */
  const tryGit = (...args) => { const r = sh("git", args); return { code: r.status, out: `${r.stdout}${r.stderr}`.trim() }; };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => readFileSync(join(root, file), "utf8");
  /** Commit everything `git status` shows, as `git add -A` does; then the tree must be clean. */
  const commitAll = (message) => {
    git("add", "-A");
    git("commit", "-q", "-m", message);
    if (status() !== "") throw new Fixture(`the tree is not clean after the commit "${message}": ${status()}`);
  };
  const status = () => git("status", "--porcelain");
  const onus = (args, more) => {
    const r = sh("node", [CLI, ...args], more);
    const out = (r.stdout ?? "").trimEnd();
    return { code: r.status, out, last: out.split("\n").pop(), err: (r.stderr ?? "").trim().split("\n").slice(-3).join(" | ") };
  };
  /** The request, one check, the lock, and the plan commit with acceptance/ alone. */
  const plan = (sprint, name, text) => {
    put(`acceptance/${sprint}/REQUEST.md`, `Sprint ${sprint}.\n`);
    put(`acceptance/${sprint}/${name}`, text);
    const r = onus(["lock", sprint]);
    if (r.code !== 0) throw new Fixture(`onus lock ${sprint} gave exit ${r.code}: ${r.err}`);
    git("add", "-A", "--", "acceptance");
    git("commit", "-q", "-m", `plan: ${sprint}`);
    if (status() !== "") throw new Fixture(`onus lock ${sprint} left more than acceptance/: ${status()}`);
  };
  /** The first verify of a sprint passes and writes its evidence; all that git shows is committed. */
  const prove = (sprint, ...more) => {
    const r = onus(["verify", sprint, ...more]);
    if (r.code !== 0) throw new Fixture(`onus verify ${sprint} gave exit ${r.code}: ${r.last} ${r.err}`);
    if (!status().split("\n").some((l) => l.slice(3) === "evidence/" || l.slice(3) === `evidence/${sprint}.md`)) throw new Fixture(`onus verify ${sprint} wrote no evidence/${sprint}.md: ${status()}`);
    commitAll(`evidence: ${sprint}`);
  };
  /** Each file of the work tree (not .git) with the hash of its bytes: tracked, untracked and ignored alike. */
  const files = (prefix = "") => {
    const out = {};
    for (const e of readdirSync(join(root, prefix), { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${e.name}` : e.name;
      if (rel === ".git") continue;
      if (e.isDirectory()) Object.assign(out, files(rel));
      else out[rel] = createHash("sha256").update(readFileSync(join(root, rel))).digest("hex");
    }
    return out;
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commitAll("base");
  return { root, git, tryGit, put, read, commitAll, status, onus, plan, prove, files };
}

/** What differs between two results of `files()`: "+new", "-gone", "~changed". */
export function changes(before, after) {
  const out = [];
  for (const f of Object.keys(after)) if (!(f in before)) out.push(`+${f}`); else if (before[f] !== after[f]) out.push(`~${f}`);
  for (const f of Object.keys(before)) if (!(f in after)) out.push(`-${f}`);
  return out.sort();
}

/** Branch `work` from `main`: sprint s1 planned, its work committed, verified, and the evidence committed. */
export function proven() {
  const f = repo();
  f.git("checkout", "-q", "-b", "work");
  f.plan("s1", "1-hello.sh", says("app.txt", "hello"));
  f.put("app.txt", "hello\n");
  f.commitAll("work");
  f.prove("s1");
  return f;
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
