// Shared by the checks of base-tamper: a fixture repository in a temporary folder, driven through the CLI only
// (`onus lock`, `onus verify`, `onus ci --base main`). On `main`: a.txt, c.txt and four test files, tests/old.test.mjs,
// tests/y.test.mjs, tests/x.test.mjs and tests/z.test.mjs. Branch `work` starts at `main`. A sprint has one check
// (a file says a word); it is locked, the plan commit holds acceptance/ only, the work makes the check pass, and
// the evidence of a pass is committed. `fromBase()` then changes `main` as sprint `bench-cut` did on the real
// repository: it deletes tests/old.test.mjs and adds a test mark (`test.skip(`) to tests/y.test.mjs; `work` merges
// `main`. No lock has a test command, so no test runs. A step that is not the thing under test throws a fixture
// error (exit 2). Nothing is left behind.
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

export const OLD = "tests/old.test.mjs"; // the base deletes it
export const Y = "tests/y.test.mjs"; // the base adds a test mark to it
export const X = "tests/x.test.mjs"; // the sprint deletes it (check 3)
export const Z = "tests/z.test.mjs"; // the sprint adds a test mark to it (check 3)
const SKIP = 'test.skip("off", () => {});\n';

export function repo() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-bt-")));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env, timeout: 120_000 });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const append = (file, text) => put(file, readFileSync(join(root, file), "utf8") + text);
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, lines: `${out}\n${err}`.split("\n").filter((l) => l.trim()), short: `${out}${err}`.trim().split("\n").join(" | ") };
  };
  const ok = (...args) => {
    const r = onus(...args);
    if (r.code !== 0) fixture(`onus ${args.join(" ")} gave exit ${r.code}: ${r.short}`);
    return r;
  };
  const clean = () => { git("reset", "-q", "--hard"); git("clean", "-qfd"); };
  /** A sprint: lock, plan commit, work, verify (no base), the evidence committed. */
  const sprint = (name, file, word) => {
    put(`acceptance/${name}/REQUEST.md`, `Sprint ${name}: ${file} says ${word}.\n`);
    put(`acceptance/${name}/1-says.sh`, `#!/bin/sh\n# level: surface\ngrep -q ${word} ${file} && echo "${file} says ${word}"\n`);
    ok("lock", name, "--no-tests");
    if (!existsSync(join(root, `acceptance/${name}/LOCK.json`))) fixture(`onus lock ${name} wrote no LOCK.json`);
    commit(`plan: ${name}`, "acceptance");
    put(file, `${word}\n`);
    commit(`work: ${name}`);
    ok("verify", name);
    commit(`evidence: ${name}`, "evidence");
    clean();
  };
  /** On main: delete tests/old.test.mjs, add a test mark to tests/y.test.mjs; then `work` merges `main`. */
  const fromBase = () => {
    git("checkout", "-q", "main");
    git("rm", "-q", OLD);
    append(Y, SKIP);
    commit("bench-cut: delete old.test.mjs, skip a test in y.test.mjs");
    git("checkout", "-q", "work");
    git("merge", "-q", "--no-edit", "main");
    if (existsSync(join(root, OLD)) || !readFileSync(join(root, Y), "utf8").includes("test.skip(")) fixture("the merge of main did not bring the base's change");
  };
  /** The sprint's own work, after its evidence: delete tests/x.test.mjs, add a test mark to tests/z.test.mjs. */
  const ownChange = () => {
    git("rm", "-q", X);
    append(Z, SKIP);
    commit("later work: delete x.test.mjs, skip a test in z.test.mjs");
  };
  /** `onus ci --base main`, then a clean work tree. */
  const ci = () => { const r = onus("ci", "--base", "main"); clean(); return r; };
  /** `onus verify <sprint> [args]`, then a clean work tree. */
  const verify = (name, ...args) => { const r = onus("verify", name, ...args); clean(); return r; };

  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("a.txt", "nothing yet\n");
  put("c.txt", "nothing yet\n");
  for (const f of [OLD, Y, X, Z]) put(f, `import test from "node:test";\ntest("${f}", () => {});\n`);
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, sprint, fromBase, ownChange, ci, verify };
}

/** The tamper lines of a run that name `file`. */
export const tamperLines = (r, file) => r.lines.filter((l) => /tamper:/.test(l) && l.includes(file));
/** All tamper lines of a run. */
export const anyTamper = (r) => r.lines.filter((l) => /tamper/.test(l));
export const out = (r) => `exit ${r.code}: ${r.short}`;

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
