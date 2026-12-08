// Shared by the checks of m1-refusal: fixture repositories in a temporary folder, driven through the CLI only
// (`onus lock`, `onus verify`, `onus ci`, `onus probe`). A step that is not the thing under test throws a fixture
// error (exit 2). The file `marker` is in .gitignore: it is in the fixture's work tree, never in a clean copy, so a
// check can fail with an exit code at the lock and end otherwise (a timeout, a signal, no output) in a copy.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && k !== "ONUS_ROOT" && !k.startsWith("NODE_TEST")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** The timeout of the checks in `onus ci` and `onus probe`, in seconds: short, so that a check that sleeps ends by a timeout. */
export const TIMEOUT = "1";

/**
 * A shell check: with a.txt that says hello it passes; else with `marker` (the fixture's work tree) it fails with
 * exit 1; else (a clean copy) it does `rest`.
 */
export const shCheck = (rest) => `grep -q hello a.txt && { echo "a.txt says hello"; exit 0; }\ntest -f marker && { echo "a.txt does not say hello"; exit 1; }\n${rest}\n`;
/** In a clean copy: it ends only by the timeout. */
export const SLEEPS = "exec sleep 8";

/** A repository with one commit on `main` (a.txt, b.txt, .gitignore and `base`), `marker` in the work tree, and the branch `work`. */
export function repo({ base = {} } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-m1r-")));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const run = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`, lines: `${out}\n${err}`.split("\n"), show: `${out}${err}`.trim().split("\n").join(" | ") };
  };
  const ok = (...args) => {
    const r = run(...args);
    if (r.code !== 0) fixture(`onus ${args.join(" ")} gave exit ${r.code}: ${r.show}`);
    return r;
  };
  /** Lock a sprint with these check files and lock flags, then the plan commit (acceptance/ alone). */
  const plan = (sprint, files, ...flags) => {
    put(`acceptance/${sprint}/REQUEST.md`, `Sprint ${sprint}.\n`);
    for (const [name, text] of Object.entries(files)) put(`acceptance/${sprint}/${name}`, text);
    ok("lock", sprint, ...(flags.length ? flags : ["--no-tests"]));
    commit(`plan: ${sprint}`, "acceptance");
  };
  /** The work (these files), verify (it must pass) and the commit of the evidence. */
  const work = (sprint, files) => {
    for (const [file, text] of Object.entries(files)) put(file, text);
    commit(`work: ${sprint}`);
    ok("verify", sprint, "--base", "main");
    commit(`evidence: ${sprint}`, "evidence");
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put(".gitignore", "marker\n");
  put("a.txt", "nothing yet\n");
  put("b.txt", "b, old\n");
  for (const [file, text] of Object.entries(base)) put(file, text);
  commit("base");
  put("marker", "only in the work tree\n");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, commit, run, ok, plan, work };
}

/**
 * `onus ci` must give `ci: <sprint>: fail` with exit 1 and no tamper line, and for each [check, reasons] a line that
 * names the check and one of the reasons.
 */
export function wantRefusedFail(r, sprint, want, what) {
  const show = `\n${r.all.trim()}`;
  if (!r.lines.some((l) => l.trim().startsWith(`ci: ${sprint}: fail`))) fail(`${what}: no line "ci: ${sprint}: fail" (exit ${r.code})${show}`);
  if (r.code !== 1) fail(`${what}: exit ${r.code}, wanted 1${show}`);
  const tamper = r.lines.filter((l) => /tamper/i.test(l));
  if (tamper.length) fail(`${what}: a tamper line: ${tamper.join(" | ")}${show}`);
  for (const [file, reasons] of want) {
    if (!r.lines.some((l) => l.includes(file) && reasons.some((w) => l.toLowerCase().includes(w)))) fail(`${what}: no line names ${file} and the reason (${reasons.join(" or ")})${show}`);
  }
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
