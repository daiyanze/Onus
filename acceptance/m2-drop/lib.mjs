// Shared by the checks of m2-drop: a fixture repository in a temporary folder, driven through the CLI only
// (`onus lock`, then `onus examine <sprint> --drop "<finding>" --why <word>`). Sprint s1 is locked and its plan is
// committed. A step that is not the thing under test throws a fixture error (exit 2). Nothing is left behind.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
export const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_") && !k.startsWith("NODE_TEST")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

export const WORDS = ["not-true", "no-check", "out-of-request"];
export const EXAMINE = "evidence/s1/examine.md";

export function tmp() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-m2d-")));
  dirs.push(dir);
  return dir;
}

/** Branch `work`: sprint s1 (one check) locked, the plan commit, then the work committed. */
export function repo() {
  const root = tmp();
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env, timeout: 60_000 });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const all = `${r.stdout ?? ""}${r.stderr ?? ""}`;
    return { code: r.status, all, short: all.trim().split("\n").slice(-3).join(" | ") };
  };
  /** `onus examine s1 --drop "<finding>" --why <word>`. */
  const drop = (finding, word) => onus("examine", "s1", "--drop", finding, "--why", word);
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1: app.txt says hello.\n");
  put("acceptance/s1/1-hello.sh", "#!/bin/sh\n# level: surface\ngrep -q hello app.txt && echo \"app.txt says hello\"\n");
  const r = onus("lock", "s1");
  if (r.code !== 0 || !existsSync(join(root, "acceptance/s1/LOCK.json"))) fixture(`onus lock s1: exit ${r.code}, ${r.short}`);
  commit("plan: s1", "acceptance");
  put("app.txt", "hello\n");
  commit("work");
  return { root, git, put, read, commit, onus, drop };
}

/** The lines of a text, without a last empty one. */
export const linesOf = (text) => (text ?? "").replace(/\n$/, "").split("\n").filter((l, i, a) => !(a.length === 1 && l === ""));

/** Run a check: one line on stdout when it proved something, else what is missing. */
export async function check(fn) {
  try {
    console.log(await fn());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}
