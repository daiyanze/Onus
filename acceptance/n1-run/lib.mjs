// Shared by the checks of n1-run: a fixture repository in a temporary folder, driven through the CLI
// (`onus lock`, `onus run`), with shell commands as the agent. What the agent saw ($ONUS_SESSION, $ONUS_PROMPT)
// is written to a folder outside the repository; the session id is read back from the git folder.
// A step that is not the thing under test throws a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
export const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A temporary folder, removed when the check ends. */
export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-n1r-"));
  dirs.push(dir);
  return dir;
}

/** Branch `work`: sprint s1 locked with the one check 1-hello.sh (fails until app.txt says hello), the plan commit made. */
export function planned() {
  const root = tmp();
  const out = tmp(); // outside the repository: what the agent commands record
  const sh = (cmd, args, extra = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", timeout: 120_000, env: { ...env, OUT: out, ...extra } });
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
    const last = (r.stdout ?? "").trim().split("\n").filter((l) => l.startsWith("onus run: ")).at(-1) ?? "";
    return { code: r.status, all, last, short: all.trim().split("\n").slice(-3).join(" | ") };
  };
  /** `onus run s1` with these shell commands as the agent, and more arguments. */
  const run = (start, resume, ...more) => onus("run", "s1", "--start", start, "--continue", resume, ...more);
  /** The session file of sprint s1 in the git folder. */
  const sessionPath = () => resolve(root, git("rev-parse", "--git-path", "onus-session-s1"));
  const session = () => (existsSync(sessionPath()) ? readFileSync(sessionPath(), "utf8").trim() : null);
  /** The lines that the agent commands appended to $OUT/<name>. */
  const seen = (name) => (existsSync(join(out, name)) ? readFileSync(join(out, name), "utf8").split("\n").filter(Boolean) : []);
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  put("acceptance/s1/1-hello.sh", 'grep -q hello app.txt && echo "app.txt says hello"\n');
  const r = onus("lock", "s1");
  if (r.code !== 0 || !existsSync(join(root, "acceptance/s1/LOCK.json"))) fixture(`onus lock s1: exit ${r.code}, ${r.short}`);
  commit("plan: s1", "acceptance");
  return { root, out, git, put, commit, onus, run, session, sessionPath, seen };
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

/** The text of a file of the repository under test. */
export const read = (file) => readFileSync(join(ROOT, file), "utf8");
