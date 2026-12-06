// Shared by the checks of n1-result: a fixture repository in a temporary
// folder, driven through the CLI only (`onus lock`, `onus verify`).
// A step that is not the thing under test throws a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
  const dir = mkdtempSync(join(tmpdir(), "onus-n1r-"));
  dirs.push(dir);
  return dir;
}

export const HELLO = 'grep -q hello app.txt && echo "app.txt says hello"\n';
export const LOCK = "acceptance/s1/LOCK.json";

/** A repository with one commit on `main`, the branch `work` checked out, and sprint s1 with its request. */
export function repo() {
  const root = tmp();
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text, mode) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
    if (mode) chmodSync(join(root, file), mode);
  };
  const read = (file) => readFileSync(join(root, file), "utf8");
  const has = (file) => existsSync(join(root, file));
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    const all = `${out}${err}`;
    return { code: r.status, out, err, all, lines: all.split("\n"), short: all.trim().split("\n").slice(-3).join(" | ") };
  };
  const lock = () => JSON.parse(read(LOCK));
  const setLock = (value) => put(LOCK, `${JSON.stringify(value, null, 2)}\n`);
  /** `onus verify s1`; the evidence text it wrote, then removed. */
  const verify = (...args) => {
    const r = onus("verify", "s1", ...args);
    const path = join(root, "evidence", "s1.md");
    r.evidence = existsSync(path) ? readFileSync(path, "utf8") : "";
    rmSync(join(root, "evidence"), { recursive: true, force: true });
    return r;
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  return { root, git, put, read, has, commit, onus, lock, setLock, verify };
}

/** `onus lock` must refuse: a non-zero exit, a line that names the file and the reason, and no LOCK.json. */
export function wantRefused(f, r, file, reason, what) {
  const named = r.lines.some((l) => l.includes(file) && l.includes(reason));
  if (r.code !== 0 && named && !f.has(LOCK)) return;
  fail(`${what}: wanted a refusal (exit not 0, a line with "${file}" and "${reason}", no LOCK.json); got exit ${r.code}, LOCK.json ${f.has(LOCK) ? "made" : "not made"}, output: ${r.short || "(none)"}`);
}

/** Branch `work`: s1 planned with one check and `--tests <command>`, the plan commit made. Returns the lock result. */
export function plannedWithTests(f, tests, ...more) {
  f.put("acceptance/s1/1-hello.sh", HELLO);
  const r = f.onus("lock", "s1", "--tests", tests, ...more);
  if (r.code !== 0 || !f.has(LOCK)) fail(`onus lock s1 --tests with a failing command made no lock: exit ${r.code}, ${r.short}`);
  f.commit("plan: s1", "acceptance");
  return r;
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
