// Shared by the checks of n1-chain: a fixture repository in a temporary
// folder, driven through the CLI only (`onus lock`, `onus verify`, `onus ci`).
// A step that is not the thing under test throws a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** A temporary folder, removed when the check ends. */
export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-n1-"));
  dirs.push(dir);
  return dir;
}

export const HELLO = 'grep -q hello app.txt && echo "app.txt says hello"\n';
export const BYE = 'grep -q bye app.txt && echo "app.txt says bye"\n';
export const LOCK = "acceptance/s1/LOCK.json";
const sha = (data) => createHash("sha256").update(data).digest("hex");

/** A repository with one commit on `main`, and the branch `work` checked out. */
export function repo() {
  const root = tmp();
  const sh = (cmd, args, input) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env, input });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => readFileSync(join(root, file), "utf8");
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const fresh = () => { git("reset", "-q", "--hard"); git("clean", "-qfd"); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, last: out.trimEnd().split("\n").pop(), short: err.trim().split("\n").slice(-3).join(" | ") };
  };
  /** A command that is not under test and must give this exit code. */
  const today = (code, ...args) => {
    const r = onus(...args);
    if (r.code !== code) fixture(`onus ${args.join(" ")} gave exit ${r.code}, not ${code}: ${r.short}`);
    fresh();
    return r;
  };
  /** The lock of s1 as an object, and the same written back in the format of `onus lock`. */
  const lock = () => JSON.parse(read(LOCK));
  const setLock = (value) => put(LOCK, `${JSON.stringify(value, null, 2)}\n`);
  /** The sha256 that the lock keeps for a file of s1. */
  const hash = (file) => sha(readFileSync(join(root, "acceptance/s1", file)));
  /** The git blob id of the lock at HEAD. */
  const blob = () => git("rev-parse", `HEAD:${LOCK}`);
  /** `onus verify s1` in the work tree as it is; the evidence it writes is removed after. */
  const verify = (...args) => {
    const r = onus("verify", "s1", ...args);
    rmSync(join(root, "evidence"), { recursive: true, force: true });
    return r;
  };
  /** `onus ci` at a branch, in a clean checkout. */
  const ci = (branch, ...args) => {
    git("checkout", "-q", branch);
    const r = onus("ci", ...args);
    fresh();
    return r;
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, read, commit, fresh, onus, today, lock, setLock, hash, blob, verify, ci };
}

/** Branch `work`: sprint s1 planned (one check) and its work committed, with no evidence yet. */
export function worked() {
  const f = planned();
  f.put("app.txt", "hello\n");
  f.commit("work");
  return f;
}

/** Verify passes, the evidence is committed, and verify with the evidence required passes. */
export function prove(f) {
  const r = f.onus("verify", "s1", "--base", "main");
  if (r.code !== 0) fixture(`onus verify s1 gave exit ${r.code}: ${r.short}`);
  f.commit("evidence: s1", "evidence");
  f.today(0, "verify", "s1", "--base", "main", "--require-evidence");
}

/** Branch `work`: an honest pull request to `main`, evidence committed. */
export function honest() {
  const f = worked();
  prove(f);
  return f;
}

/** Branch `work`: s1 locked with one check, and the plan commit made. */
export function planned() {
  const f = repo();
  f.put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  f.put("acceptance/s1/1-hello.sh", HELLO);
  const r = f.onus("lock", "s1");
  if (r.code !== 0) fixture(`onus lock s1 gave exit ${r.code}: ${r.short}`);
  f.commit("plan: s1", "acceptance");
  return f;
}

/** From an honest `work`: branch `more`, where 2-bye.sh was added with `onus lock --add`, worked and proved. */
export function more() {
  const f = honest();
  f.git("checkout", "-q", "-b", "more");
  f.put("acceptance/s1/2-bye.sh", BYE);
  const r = f.onus("lock", "s1", "--add", "2-bye.sh");
  if (r.code !== 0) fixture(`onus lock s1 --add 2-bye.sh gave exit ${r.code}: ${r.short}`);
  f.commit("add a check", "acceptance");
  f.put("app.txt", "hello bye\n");
  f.commit("more work");
  prove(f);
  return f;
}

/** `onus verify` must give tamper: exit 2, last line `verify: tamper`, and each of these words in a `tamper:` line. */
export function wantVerifyTamper(r, what, ...words) {
  const lines = r.err.split("\n").filter((l) => l.startsWith("tamper: "));
  const ok = r.code === 2 && r.last.startsWith("verify: tamper") && words.every((w) => lines.some((l) => l.includes(w)));
  if (ok) return;
  fail(`${what}: wanted exit 2, "verify: tamper"${words.length ? ` and a tamper line with ${words.map((w) => `"${w}"`).join(", ")}` : ""}; got exit ${r.code}, "${r.last}"${lines.length ? `, ${lines.join(" | ")}` : ", no tamper line"}`);
}

/** The result of `onus ci` must be this exit code and a last line `ci: ...<word>...`. */
export function wantCi(r, code, word, what) {
  if (r.code === code && r.last.startsWith("ci: ") && r.last.includes(word)) return;
  fail(`${what}: wanted exit ${code} and a last line "ci: ${word}", got exit ${r.code} and "${r.last}"${r.short ? ` (${r.short})` : ""}`);
}

/** The files of a memory folder. */
export const memoryFiles = (dir) => (existsSync(dir) ? readdirSync(dir).sort() : []);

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
