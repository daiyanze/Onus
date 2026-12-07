// Shared by the checks of m1-state: a fixture repository in a temporary folder, driven through the CLI
// (`onus lock`, `onus verify`, `onus ci`). Sprint s1 has one check, 1-hello.sh, and a test command; each one counts
// its own runs in a folder outside the repository ($COUNT): the check writes a line to `passes` each time it passes,
// the test command a line to `tests` each time it runs. A step that is not the thing under test throws a fixture
// error (exit 2).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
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

/** A temporary folder (its real path), removed when the check ends. */
export function tmp() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-m1s-")));
  dirs.push(dir);
  return dir;
}

const CHECK = 'if grep -q hello app.txt; then echo pass >> "$COUNT/passes"; echo "app.txt says hello"; else echo "app.txt does not say hello"; exit 1; fi\n';
const TESTS = 'echo run >> "$COUNT/tests"';

/**
 * Branch `work` from `main`: sprint s1 locked (`--tests` the counting command), the plan commit made, then the work
 * (app.txt says hello) committed. Nothing is verified yet.
 */
export function done() {
  const root = tmp();
  const count = tmp();
  const sh = (cmd, args, extra = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: { ...env, COUNT: count, ...extra } });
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
    const result = all.split("\n").find((l) => /^(verify|ci): /.test(l)) ?? "";
    return { code: r.status, out: r.stdout ?? "", all, result, short: all.trim().split("\n").slice(-3).join(" | ") };
  };
  const seen = (name) => (existsSync(join(count, name)) ? readFileSync(join(count, name), "utf8").split("\n").filter(Boolean).length : 0);
  const logPath = () => resolve(root, git("rev-parse", "--git-path", "onus-log.jsonl"));
  const logText = () => (existsSync(logPath()) ? readFileSync(logPath(), "utf8") : "");
  const log = () => logText().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((l) => l.sprint === "s1");
  const evidencePath = join(root, "evidence", "s1.md");
  const evidence = () => (existsSync(evidencePath) ? { text: readFileSync(evidencePath, "utf8"), mtime: statSync(evidencePath).mtimeMs } : null);
  /** The tree id of the work tree as it is, with no evidence/, through a temporary index (as the run log has it). */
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
  put("lib.test.mjs", "// a test file, so that the lock needs --tests\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  put("acceptance/s1/1-hello.sh", CHECK);
  const r = onus("lock", "s1", "--tests", TESTS);
  if (r.code !== 0 || !existsSync(join(root, "acceptance/s1/LOCK.json"))) fixture(`onus lock s1: exit ${r.code}, ${r.short}`);
  if (seen("passes") !== 0) fixture("the check passed at the lock");
  commit("plan: s1", "acceptance");
  put("app.txt", "hello\n");
  commit("work");
  return { root, count, git, put, commit, onus, seen, log, logText, evidence, evidencePath, tree };
}

/**
 * The first verify passes and runs the check one time; the second, on the same state, must start no check and no
 * test. Returns the two results. Fails (not met) when the second run started the check.
 */
export function twice(f) {
  const first = f.onus("verify", "s1");
  if (first.code !== 0 || !first.result.startsWith("verify: pass") || f.seen("passes") !== 1) fixture(`first onus verify s1: wanted pass with one run of the check; got exit ${first.code}, ${f.seen("passes")} runs, ${first.short}`);
  if (!f.evidence()) fixture("the first onus verify wrote no evidence/s1.md");
  const second = f.onus("verify", "s1");
  if (f.seen("passes") !== 1) fail(`a second onus verify on the same state that passed ran the check again: the check counts ${f.seen("passes")} runs, wanted 1 (${second.short})`);
  return { first, second };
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
