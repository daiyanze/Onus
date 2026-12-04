// Shared by the checks of a3-hook: a temporary git repository with one locked
// sprint `s1`, driven through the CLI only. Steps that need only what the
// command does before this sprint (`lock`, `verify <sprint>`) end as a
// fixture error; `onus verify --hook` is the thing under test.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
const CLI = join(ROOT, "scripts", "onus.mjs");
// No GIT_* of the caller, and no ONUS_SPRINT: `onus run` sets it for the agent, and so for these checks.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && k !== "ONUS_SPRINT"));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };

/** The name of the one check of the fixture sprint. */
export const CHECK = "1-hello.sh";
const HELLO = 'grep -q hello app.txt && echo "app.txt says hello"\n';

/**
 * A repository with `main` (app.txt: "nothing yet") and the branch `branch`
 * checked out, where sprint `s1` is locked and its plan commit made. The
 * work is not there: `onus verify s1` gives fail.
 */
export function repo(branch = "onus/s1") {
  const root = mkdtempSync(join(tmpdir(), "onus-a3-"));
  dirs.push(root);
  const sh = (cmd, args, more = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: { ...env, ...more } });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (args, more) => {
    const r = sh("node", [CLI, ...args], more);
    return { code: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
  };
  /** A command of today that must give this exit code. */
  const today = (code, ...args) => {
    const r = onus(args);
    if (r.code !== code) throw new Fixture(`onus ${args.join(" ")} gave exit ${r.code}, not ${code}: ${r.stderr.trim().split("\n").slice(-3).join(" | ")}`);
  };
  /** The command under test: `onus verify --hook`, with no sprint argument. */
  const hook = (more = {}) => onus(["verify", "--hook"], more);
  /** The work of the sprint, committed. */
  const work = () => { put("app.txt", "hello\n"); commit("work", "app.txt"); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", branch);
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  put(`acceptance/s1/${CHECK}`, HELLO);
  today(0, "lock", "s1");
  commit("plan: s1", "acceptance");
  return { root, git, put, commit, onus, today, hook, work };
}

const shown = (r) => {
  const text = `${r.stdout}${r.stderr}`.trim().split("\n").slice(-2).join(" | ");
  return `exit ${r.code}${text ? ` and "${text}"` : " and no output"}`;
};

/** The hook must end with this exit code. */
export function wantExit(r, code, what) {
  if (r.code !== code) fail(`${what}: wanted exit ${code}, got ${shown(r)}`);
}

/** The hook must end with exit 2 and name this on stderr. */
export function wantNamed(r, name, what) {
  wantExit(r, 2, what);
  if (!r.stderr.includes(name)) fail(`${what}: wanted "${name}" on stderr, got ${shown(r)}`);
}

/** The hook must do nothing: exit 0, nothing on stdout, nothing on stderr. */
export function wantSilent(r, what) {
  if (r.code !== 0 || r.stdout.trim() || r.stderr.trim()) fail(`${what}: wanted exit 0 and no output, got ${shown(r)}`);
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
