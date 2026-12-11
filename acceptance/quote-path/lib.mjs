// Shared by the checks of quote-path. A fixture repository in a temporary folder, driven through the CLI only
// (`node <repo>/scripts/onus.mjs lock|verify ...`). It holds test files whose paths git quotes: the Django file
// tests/staticfiles_tests/apps/test/static/test/⊗.txt, and test files with a space and with a double quote in their
// names. core.quotePath is set to its default (true) in the fixture, so the machine's git config does not matter.
// Sprint s1 has one check that passes when app.txt says hello. `onus lock s1 --no-tests`, the plan commit, the work
// commit. A step that is not the thing under test throws a fixture error (exit 2). Nothing is left behind.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
export const CLI = join(ROOT, "scripts", "onus.mjs");
/** The reported symptom, in the failing output of a check that shows the bug. */
export const SYMPTOM = "test file deleted";
export const DJANGO = "tests/staticfiles_tests/apps/test/static/test/⊗.txt";
export const QUOTED = "tests/staticfiles_tests/apps/test/static/test/\\342\\212\\227.txt";
/** Test files whose paths git quotes or that hold a space. */
export const ODD = [DJANGO, "tests/data/with space.txt", 'tests/data/say "hi".txt', "tests/données/café.test.mjs"];
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs.reverse()) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** A real temporary folder, removed when the check ends. */
export function tmp(prefix = "onus-qp-") {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  dirs.push(dir);
  return dir;
}

export function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", env, timeout: 600_000, ...opts });
  return { code: r.status, out: r.stdout ?? "", err: r.stderr ?? "" };
}

const CHECK = `// level: surface
import { readFileSync } from "node:fs";
if (!readFileSync("app.txt", "utf8").includes("hello")) { console.log("app.txt lacks hello"); process.exit(1); }
console.log("app.txt says hello");
`;

/** The fixture repository on branch `work`: the odd test files, sprint s1 locked, the plan commit, the work commit. */
export function repo() {
  const root = tmp();
  const git = (...args) => {
    const r = sh("git", args, { cwd: root });
    if (r.code !== 0) fixture(`git ${args.join(" ")}: ${r.err}`);
    return r.out.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args], { cwd: root, timeout: 300_000 });
    return { ...r, all: `${r.out}${r.err}`, short: `${r.out}${r.err}`.trim().split("\n").slice(-4).join(" | ") };
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  git("config", "core.quotePath", "true");
  put("app.txt", "nothing yet\n");
  for (const f of ODD) put(f, f.endsWith(".mjs") ? "export const x = 1;\n" : "data\n");
  commit("base");
  const listed = git("ls-files");
  if (!listed.includes(QUOTED)) fixture(`git ls-files does not quote the Django path with core.quotePath=true: ${listed}`);
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1: app.txt says hello.\n");
  put("acceptance/s1/1-hello.mjs", CHECK);
  const l = onus("lock", "s1", "--no-tests");
  if (l.code !== 0) fixture(`onus lock s1: exit ${l.code}, ${l.short}`);
  commit("plan: s1", "acceptance");
  put("app.txt", "hello\n");
  commit("work");
  return { root, git, put, commit, onus, verify: () => onus("verify", "s1") };
}

/** Runs `fn`; prints its line and exits 0, or prints the reason and exits 1 (not met) or 2 (fixture error). */
export function check(fn) {
  try {
    console.log(fn());
    process.exit(0);
  } catch (e) {
    if (e instanceof Missing) { console.log(`FAIL: ${e.message}`); process.exit(1); }
    console.log(`fixture error: ${e instanceof Fixture ? e.message : e.stack}`);
    process.exit(2);
  }
}
