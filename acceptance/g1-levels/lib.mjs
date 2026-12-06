// Shared by the checks of g1-levels: fixture repositories in a temporary folder, driven through the CLI only
// (`onus lock`, `onus lock --add`, `onus verify`). A step that is not the thing under test throws a fixture
// error (exit 2).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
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
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-g1-")));
  dirs.push(dir);
  return dir;
}

export const LEVELS = ["surface", "test", "structure"];
export const LOCK = "acceptance/s1/LOCK.json";

/**
 * A fixture check (`.sh`) that fails until app.txt holds the word `word`. `level` is put on line 2 as
 * `# level: <level>`; with no level, line 2 is a plain comment.
 */
export const shCheck = (word, level = null) =>
  `#!/bin/sh\n${level ? `# level: ${level}` : "# a check of app.txt"}\ngrep -qw ${word} app.txt && echo "app.txt says ${word}"\n`;

/** A repository with one commit on `main` (app.txt says "nothing"), and the branch `work` checked out. */
export function repo() {
  const root = tmp();
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: ENV });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  const remove = (file) => rmSync(join(root, file), { force: true });
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`.trim(), last: out.trimEnd().split("\n").pop() ?? "" };
  };
  /** `onus lock s1 --no-tests`, or `onus lock s1 --add <file>`. */
  const lock = () => onus("lock", "s1", "--no-tests");
  const add = (file) => onus("lock", "s1", "--add", file);
  /** `onus verify s1 --base main`, with the evidence text; the evidence folder is removed after. */
  const verify = () => {
    const r = onus("verify", "s1", "--base", "main");
    r.evidence = read("evidence/s1.md") ?? "";
    rmSync(join(root, "evidence"), { recursive: true, force: true });
    return r;
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  return { root, git, put, read, remove, commit, onus, lock, add, verify };
}

/**
 * A repository where s1 is locked with these checks ({ file: [word, level] }), the plan commit is made, and the
 * work (app.txt holds each word) is committed. `onus lock` must take the lock.
 */
export function worked(checks) {
  const f = repo();
  for (const [file, [word, level]] of Object.entries(checks)) f.put(`acceptance/s1/${file}`, shCheck(word, level));
  const l = f.lock();
  if (l.code !== 0) fixture(`onus lock s1 gave exit ${l.code}: ${l.all}`);
  f.commit("plan: s1", "acceptance");
  f.put("app.txt", `${Object.values(checks).map(([w]) => w).join(" ")}\n`);
  f.commit("work");
  return f;
}

/** The lines of the evidence before its first `## ` heading: the first part. */
export const firstPart = (text) => {
  const all = text.split("\n");
  const end = all.findIndex((l) => l.startsWith("## "));
  return all.slice(0, end < 0 ? all.length : end);
};

/** The result line of the evidence (`**<result>** · n of m checks pass · ...`) and the three non-empty lines after it. */
export const nearResult = (text) => {
  const all = text.split("\n");
  const i = all.findIndex((l) => /^\*\*\w+.*\*\* · \d+ of \d+ checks pass/.test(l));
  if (i < 0) return [];
  return [all[i], ...all.slice(i + 1).filter((l) => l.trim() && !l.startsWith("#")).slice(0, 3)];
};

/** True when the line gives the count `n` for the level `word` ("3 surface", "surface: 3", "`surface` 3", ...). */
export const givesCount = (line, word, n) =>
  new RegExp(`(?<![\\d.])${n}\\s*(?:[x×]\\s*)?\`?${word}\\b|\\b${word}\`?s?\\s*[:=(]?\\s*${n}(?![\\d.])`, "i").test(line);

/** A line that says no level is stated. */
export const NO_LEVEL = /\bno\b[^.\n]{0,30}\blevels?\b[^.\n]{0,30}\bstated\b|\blevels?\b[^.\n]{0,30}\bnot stated\b/i;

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
