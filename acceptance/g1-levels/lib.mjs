// Shared by the checks of g1-levels: fixture repositories in a temporary folder, driven through the CLI only
// (`onus lock`, `onus verify`). A step that is not the thing under test throws a fixture error (exit 2).
// The level of a check is a comment in its first lines: `# level: <level>` (shell) or `// level: <level>` (node).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
const CLI = join(ROOT, "scripts", "onus.mjs");
// No git variables, no ONUS_ROOT or ONUS_SPRINT of an outer run, no node:test context of an outer test run.
export const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_") && !k.startsWith("NODE_TEST")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };
const sha = (data) => createHash("sha256").update(data).digest("hex");

/** A temporary folder (its real path), removed when the check ends. */
export function tmp() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-g1-")));
  dirs.push(dir);
  return dir;
}

export const LOCK = "acceptance/s1/LOCK.json";

/**
 * A fixture check of sprint s1 that passes when app.txt has `word`. With `level`, its second line states it in
 * the form of this sprint (`# level: <level>`); with no level, the file has no level line.
 */
export const shCheck = (word, level = null) =>
  `#!/bin/sh\n${level ? `# level: ${level}\n` : ""}grep -q ${word} app.txt && echo "app.txt says ${word}"\n`;

/** A repository with one commit on `main` (app.txt), and the branch `work` checked out. No test files. */
export function repo() {
  const root = tmp();
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: ENV, maxBuffer: 64 * 1024 * 1024 });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : "");
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`.trim(), last: out.trimEnd().split("\n").pop() ?? "" };
  };
  const has = (file) => existsSync(join(root, file));
  /** `onus verify s1 --base main`, and the evidence it wrote (the folder evidence/ is removed after). */
  const verify = () => {
    const r = onus("verify", "s1", "--base", "main");
    const evidence = read("evidence/s1.md");
    rmSync(join(root, "evidence"), { recursive: true, force: true });
    return { ...r, evidence };
  };
  /** The sha256 that a lock keeps for a file of s1. */
  const hash = (file) => sha(readFileSync(join(root, "acceptance/s1", file)));
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  return { root, git, put, read, commit, onus, has, verify, hash };
}

/** The tamper lines of a verify, or "" when there are none. */
export const tamperLines = (r) => r.err.split("\n").filter((l) => l.startsWith("tamper: ")).join(" | ");

/** The first part of an evidence file: the lines before its first `## ` heading. */
export const firstPart = (evidence) => evidence.split(/^## /m)[0];

/** The number that the text gives for a level: `2 test`, `test: 2`, `test 2`, `test (2)`, `2 × test`. Or null. */
export function countOf(text, level) {
  const m = new RegExp(`(?<![\\w.])(\\d+)\\s*(?:[x×]\\s*)?[\`*_"']*${level}\\b|\\b${level}\\b[\`*_"']*\\s*[:=(]?\\s*(\\d+)(?![\\w.])`, "i").exec(text);
  return m ? Number(m[1] ?? m[2]) : null;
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
