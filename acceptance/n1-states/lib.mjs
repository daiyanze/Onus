// Shared by the checks of n1-states: a fixture repository in a temporary folder,
// driven through the CLI (`onus lock`, `onus verify`); the run log is read back from the git folder.
// A step that is not the thing under test throws a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
export const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** A temporary folder, removed when the check ends. */
export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-n1s-"));
  dirs.push(dir);
  return dir;
}

export const HELLO = 'grep -q hello app.txt && echo "app.txt says hello"\n';

/** Branch `work`: sprint s1 locked with the one check 1-hello.sh (fails until app.txt says hello), the plan commit made. */
export function planned() {
  const root = tmp();
  const sh = (cmd, args, extra = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: { ...env, ...extra } });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const all = `${r.stdout ?? ""}${r.stderr ?? ""}`;
    const result = all.split("\n").find((l) => l.startsWith("verify: ")) ?? "";
    return { code: r.status, all, result, short: all.trim().split("\n").slice(-2).join(" | ") };
  };
  const logPath = () => resolve(root, git("rev-parse", "--git-path", "onus-log.jsonl"));
  /** The lines of the run log for sprint s1. */
  const log = () => (existsSync(logPath()) ? readFileSync(logPath(), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []).filter((l) => l.sprint === "s1");
  /** `onus verify s1`; the evidence folder it wrote is removed. */
  const verify = () => {
    const r = onus("verify", "s1");
    rmSync(join(root, "evidence"), { recursive: true, force: true });
    return r;
  };
  /** The tree id of the work tree as it is, with no evidence/: files git does not ignore, tracked or not, through a temporary index. */
  const tree = () => {
    const index = join(tmp(), "index");
    const run = (...args) => {
      const r = sh("git", args, { GIT_INDEX_FILE: index });
      if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
      return r.stdout.trim();
    };
    run("add", "-A", "--", ".", ":(exclude)evidence");
    return run("write-tree");
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  put("acceptance/s1/1-hello.sh", HELLO);
  const r = onus("lock", "s1");
  if (r.code !== 0 || !existsSync(join(root, "acceptance/s1/LOCK.json"))) fixture(`onus lock s1: exit ${r.code}, ${r.short}`);
  commit("plan: s1", "acceptance");
  return { root, git, put, commit, onus, verify, log, tree };
}

/** Run a check: one line on stdout when it proved something, else what is missing. */
export async function check(body) {
  try {
    console.log(await body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}
