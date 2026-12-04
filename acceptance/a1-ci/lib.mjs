// Shared by the checks of a1-ci: a fixture pull request in a temporary git
// repository, driven through the CLI only. Steps that need only `lock` and
// `verify` throw a fixture error; only `ci` is the thing under test.
import { spawnSync } from "node:child_process";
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

/** A temporary directory, removed when the check ends. */
export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-ci-"));
  dirs.push(dir);
  return dir;
}

export const HELLO = 'grep -q hello app.txt && echo "app.txt says hello"\n';
export const BYE = 'grep -q bye app.txt && echo "app.txt says bye"\n';

/** A repository with one commit on `main`, and the branch `work` checked out. */
export function repo() {
  const root = tmp();
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  /** A clean checkout, as each CI run has. */
  const fresh = () => { git("reset", "-q", "--hard"); git("clean", "-qfd"); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    return { code: r.status, last: (r.stdout ?? "").trimEnd().split("\n").pop(), err: (r.stderr ?? "").trim().split("\n").slice(-3).join(" | ") };
  };
  /** A command of today (`lock`, `verify`) that must give this exit code. */
  const today = (code, ...args) => {
    const r = onus(...args);
    if (r.code !== code) throw new Fixture(`onus ${args.join(" ")} gave exit ${r.code}, not ${code}: ${r.err}`);
    fresh();
  };
  /** The request, one check, the lock, and the plan commit with acceptance/ alone. */
  const plan = (sprint, name, text) => {
    put(`acceptance/${sprint}/REQUEST.md`, `Sprint ${sprint}.\n`);
    put(`acceptance/${sprint}/${name}`, text);
    const r = onus("lock", sprint);
    if (r.code !== 0) throw new Fixture(`onus lock ${sprint} gave exit ${r.code}: ${r.err}`);
    commit(`plan: ${sprint}`, "acceptance");
  };
  /** Verify passes, the evidence is committed, and today's gate accepts it. */
  const prove = (sprint, ...base) => {
    const r = onus("verify", sprint, ...base);
    if (r.code !== 0) throw new Fixture(`onus verify ${sprint} gave exit ${r.code}: ${r.err}`);
    commit(`evidence: ${sprint}`, "evidence");
    today(0, "verify", sprint, ...base, "--require-evidence");
  };
  /** The new command, at a branch, in a clean checkout. */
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
  return { root, git, put, commit, fresh, onus, today, plan, prove, ci };
}

/** Branch `work`: sprint s1 planned and its work committed, with no evidence yet. */
export function worked() {
  const f = repo();
  f.plan("s1", "1-hello.sh", HELLO);
  f.put("app.txt", "hello\n");
  f.commit("work");
  return f;
}

/** Branch `work`: an honest pull request to `main`, evidence committed. */
export function honest() {
  const f = worked();
  f.prove("s1", "--base", "main");
  return f;
}

/** The result of `onus ci` must be this exit code and a last line `ci: ...<word>...`. */
export function want(r, code, word, what) {
  if (r.code === code && r.last.startsWith("ci: ") && r.last.includes(word)) return;
  fail(`${what}: wanted exit ${code} and a last line "ci: ${word}", got exit ${r.code} and "${r.last}"${r.err ? ` (${r.err})` : ""}`);
}

/** A workflow file as text with the comments taken out, or null. */
export function workflow(name) {
  const path = join(ROOT, ".github", "workflows", name);
  if (!existsSync(path)) return null;
  return readFileSync(path, "utf8").split("\n").filter((l) => !/^\s*#/.test(l)).map((l) => l.replace(/\s+#.*$/, "")).join("\n");
}

export const workflows = () => {
  const dir = join(ROOT, ".github", "workflows");
  return existsSync(dir) ? readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)) : [];
};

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
