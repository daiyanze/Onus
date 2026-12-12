// For the tests: a git repository in a temp folder, a sprint in it, and the onus command line.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lock } from "./onus.mjs";

export const CLI = join(dirname(fileURLToPath(import.meta.url)), "onus.mjs");
export const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|ONUS_|GITHUB_)/.test(k)));
/** A check that passes when `file` holds `word`, with one line of output. */
export const says = (word, file = "app.txt") => `grep -q "${word}" ${file} && echo "${file} says ${word}"\n`;
/** A .mjs check that passes when app.txt holds `needs`; `head`: its first lines. */
export const body = (head, needs = "hello") => `${head}\nimport { readFileSync } from "node:fs";\nif (!readFileSync("app.txt", "utf8").includes(${JSON.stringify(needs)})) { console.log("no ${needs}"); process.exit(1); }\nconsole.log("has ${needs}");\n`;

/** A repository with `files` committed on main, and the branch `work` checked out. */
export function repo(files = { "app.txt": "nothing yet\n" }) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-t-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
  /** put(file, text), or put({ file: text, ... }). */
  const put = (file, text) => { for (const [f, t] of Object.entries(typeof file === "string" ? { [file]: text } : file)) { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), t); } };
  const get = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "--allow-empty", "-m", message); return git("rev-parse", "HEAD"); };
  const onus = (...args) => { const r = spawnSync(process.execPath, [CLI, ...args], { cwd: root, encoding: "utf8", env: ENV, input: "" }); return { code: r.status, out: r.stdout, all: `${r.stdout}${r.stderr}` }; };
  /** onus with `args`; its exit code must be `code`. */
  const expect = (code, ...args) => { const r = onus(...args); assert.equal(r.code, code, r.all); return r; };
  git("init", "-q", "-b", "main");
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"]]) git("config", k, v);
  for (const [file, text] of Object.entries(files)) put(file, text);
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, get, commit, onus, expect, lockOf: () => JSON.parse(get("acceptance/s1/LOCK.json")), done: () => rmSync(root, { recursive: true, force: true }) };
}

/** `fn(repo(files))`, then the repository goes. */
export function withRepo(fn, files) {
  const f = repo(files);
  try { return fn(f); } finally { f.done(); }
}

/** Sprint `name` in the work tree: REQUEST.md and `checks`, not locked. */
export const draft = (f, checks, name = "s1") => f.put({ [`acceptance/${name}/REQUEST.md`]: `Sprint ${name}.\n`, ...Object.fromEntries(Object.entries(checks).map(([c, t]) => [`acceptance/${name}/${c}`, t])) });
/** The draft, locked with `options`, then the plan commit. Returns the plan commit. */
export function plan(f, checks, options = {}, name = "s1") {
  draft(f, checks, name);
  lock(f.root, name, options);
  return f.commit(`plan: ${name}`);
}
