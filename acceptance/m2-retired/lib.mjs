// Shared by the checks of m2-retired: a fixture repository in a temporary folder, driven through the CLI only
// (`onus lock`, `onus verify`, `onus ci --base main`). On branch `work`, sprint s1 has two checks:
// 1-hello.sh (a.txt says hello) and 2-keep.sh (c.txt says keep). Both are locked, the work makes both pass, and the
// evidence of a pass is committed. Then a later commit breaks 2-keep.sh (and, with `breakBoth`, 1-hello.sh too).
// Each check writes a mark file in a folder outside the repository each time it runs, so a check can see which ran.
// A step that is not the thing under test throws a fixture error (exit 2). Nothing is left behind.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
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

export const ONE = "acceptance/s1/1-hello.sh";
export const TWO = "acceptance/s1/2-keep.sh";

function tmp() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-m2r-")));
  dirs.push(dir);
  return dir;
}

/** The fixture. `breakBoth`: the later commit breaks 1-hello.sh too. */
export function repo({ breakBoth = false } = {}) {
  const root = tmp();
  const marks = tmp();
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env, timeout: 120_000 });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`, lines: `${out}\n${err}`.split("\n").filter((l) => l.trim()), short: `${out}${err}`.trim().split("\n").join(" | ") };
  };
  const ok = (...args) => {
    const r = onus(...args);
    if (r.code !== 0) fixture(`onus ${args.join(" ")} gave exit ${r.code}: ${r.short}`);
    return r;
  };
  const checkText = (name, file, word) => `#!/bin/sh\n# level: surface\ntouch "${marks}/${name}.$$"\ngrep -q ${word} ${file} && echo "${file} says ${word}"\n`;
  /** Clear the marks; after a run, the names of the checks that ran (1-hello, 2-keep). */
  const clearMarks = () => { for (const f of readdirSync(marks)) rmSync(join(marks, f), { force: true }); };
  const ran = () => [...new Set(readdirSync(marks).map((f) => f.split(".")[0]))].sort();
  /** `onus ci --base main`, then a clean work tree. */
  const ci = () => {
    clearMarks();
    const r = onus("ci", "--base", "main");
    git("reset", "-q", "--hard");
    git("clean", "-qfd");
    return r;
  };
  /** Write and commit acceptance/RETIRED.md, or with null remove it. */
  const retire = (text) => {
    if (text === null) { if (existsSync(join(root, "acceptance/RETIRED.md"))) { git("rm", "-q", "acceptance/RETIRED.md"); git("commit", "-q", "-m", "no RETIRED.md"); } return; }
    put("acceptance/RETIRED.md", text);
    commit("retired checks", "acceptance/RETIRED.md");
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  for (const f of ["a.txt", "b.txt", "c.txt"]) put(f, "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1: a.txt says hello, c.txt says keep.\n");
  put(ONE, checkText("1-hello", "a.txt", "hello"));
  put(TWO, checkText("2-keep", "c.txt", "keep"));
  ok("lock", "s1");
  if (!existsSync(join(root, "acceptance/s1/LOCK.json"))) fixture("onus lock s1 wrote no LOCK.json");
  commit("plan: s1", "acceptance");
  put("a.txt", "hello\n");
  put("c.txt", "keep\n");
  commit("work");
  ok("verify", "s1");
  commit("evidence: s1", "evidence");
  git("reset", "-q", "--hard");
  git("clean", "-qfd");
  put("c.txt", "gone\n");
  if (breakBoth) put("a.txt", "bye\n");
  commit("later work");
  return { root, git, put, read: (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), "utf8") : null), onus, ci, retire, ran };
}

/** The lines of a run that name `file` (its path, or its name) and say the word retired. */
export const retiredLines = (r, file) => r.lines.filter((l) => /retired/i.test(l) && (l.includes(file) || l.includes(file.split("/").pop())));

/** The lines of a run that say FAIL for `file`. */
export const failLines = (r, file) => r.lines.filter((l) => /FAIL/.test(l) && l.includes(file.split("/").pop()));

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
