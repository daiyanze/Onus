// Shared by the checks of n2-tests: fixture repositories in a temporary folder, with a tiny project
// (lib.mjs and its test lib.test.mjs, run by `node --test`), driven through the CLI only
// (`onus lock`, `onus verify`, `onus ci`). A step that is not the thing under test throws a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CLI = join(ROOT, "scripts", "onus.mjs");
// No git variables, no ONUS_ROOT of an outer run, no node:test context of an outer test run.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && k !== "ONUS_ROOT" && !k.startsWith("N2_") && !k.startsWith("NODE_TEST")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** A temporary folder, removed when the check ends. */
export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-n2t-"));
  dirs.push(dir);
  return dir;
}

/** The real path of a folder, or the text as it is when the folder is gone. */
export const real = (p) => { try { return realpathSync(p); } catch { return p; } };

// Twelve lines between the first test and the end of the file, so that a test added at the end is a hunk of its own.
const PAD = Array.from({ length: 12 }, (_, i) => `// line ${i + 1}`).join("\n");
const HEAD = 'import assert from "node:assert/strict";\nimport test from "node:test";\nimport * as lib from "./lib.mjs";\n\n';
/** The project's test file: one test of add, then the padding, then `tail`. `body` is the assertion of the test of add. */
export const testFile = (body = "assert.equal(lib.add(2, 3), 5);", tail = "") => `${HEAD}test("add", () => {\n  ${body}\n});\n\n${PAD}\n${tail}`;
export const ADD = "export const add = (a, b) => a + b;\n";
export const WEAK = "assert.ok(true);";
export const MUL_TEST = 'test("mul", () => {\n  assert.equal(lib.mul(2, 3), 6);\n});\n';
export const TESTS = "node --test lib.test.mjs";

/** A repository with one commit on `main` (the project: lib.mjs, lib.test.mjs and `base`), and the branch `work` checked out. */
export function repo({ cli = CLI, base = {} } = {}) {
  const root = real(tmp());
  const sh = (cmd, args, extra = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: { ...env, ...extra } });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => readFileSync(join(root, file), "utf8");
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const fresh = () => { git("reset", "-q", "--hard"); git("clean", "-qfd"); };
  const run = (extra, ...args) => {
    const r = sh("node", [cli, ...args], extra);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`, last: out.trimEnd().split("\n").pop(), short: err.trim().split("\n").slice(-3).join(" | ") };
  };
  const ok = (...args) => {
    const r = run({}, ...args);
    if (r.code !== 0) fixture(`onus ${args.join(" ")} gave exit ${r.code}: ${r.short}`);
    return r;
  };
  /** Lock sprint s1 (one check: a.txt says hello) with these lock flags; `edit` may change LOCK.json before the plan commit. */
  const plan = (flags, edit = null) => {
    put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
    put("acceptance/s1/1-hello.sh", 'grep -q hello a.txt && echo "a.txt says hello"\n');
    ok("lock", "s1", ...flags);
    if (edit) {
      const file = "acceptance/s1/LOCK.json";
      put(file, `${JSON.stringify(edit(JSON.parse(read(file))), null, 2)}\n`);
    }
    commit("plan: s1", "acceptance");
  };
  /** The work: a.txt says hello, and each file of `files` is written; then verify (it must pass) and the evidence. */
  const work = (files) => {
    put("a.txt", "hello\n");
    for (const [file, text] of Object.entries(files)) put(file, text);
    commit("work");
    ok("verify", "s1", "--base", "main");
    commit("evidence: s1", "evidence");
  };
  /** `onus ci --base main` with these arguments and variables, then a clean work tree. */
  const ci = (extra = {}, ...args) => {
    const r = run(extra, "ci", "--base", "main", ...args);
    fresh();
    return r;
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("a.txt", "nothing yet\n");
  put("lib.mjs", ADD);
  put("lib.test.mjs", testFile());
  for (const [file, text] of Object.entries(base)) put(file, text);
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, read, commit, fresh, run, ok, plan, work, ci };
}

/** The fixture of the request: the work breaks add, and the old assertion is made weak. `added`: a new test of mul in the same file too. */
export function weakened({ cli = CLI, flags = ["--tests", TESTS], edit = null, added = false, base = {}, extra = {} } = {}) {
  const f = repo({ cli, base });
  f.plan(flags, edit);
  f.work({
    "lib.mjs": `export const add = (a, b) => a - b;\n${added ? "export const mul = (a, b) => a * b;\n" : ""}`,
    "lib.test.mjs": testFile(WEAK, added ? MUL_TEST : ""),
    ...extra,
  });
  return f;
}

/** The lines of `onus ci` output (stdout and stderr) that name `file` with these words. */
export const linesWith = (r, ...words) => r.all.split("\n").filter((l) => words.every((w) => l.toLowerCase().includes(w.toLowerCase())));

/** The lines of a log file. */
export const logLines = (file) => { try { return readFileSync(file, "utf8").split("\n").filter(Boolean); } catch { return []; } };

/** The result of `onus ci` must be this exit code and a last line `ci: <word>...`. */
export function wantCi(r, code, word, what) {
  if (r.code === code && r.last.startsWith(`ci: ${word}`)) return;
  fail(`${what}: wanted exit ${code} and a last line "ci: ${word}...", got exit ${r.code} and "${r.last}"${r.short ? ` (${r.short})` : ""}\n${r.out.trim()}`);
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
