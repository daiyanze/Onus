// Shared by the checks of m1-base: fixture repositories in a temporary
// folder, driven through the CLI only (`onus lock`, `onus verify`, `onus ci`).
// A step that is not the thing under test throws a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && k !== "ONUS_ROOT"));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** The line that the rule writes for a file of work before the plan commit. */
export const EARLY = "work before the plan commit";

/** A workflow file that `onus workflow` accepts. */
export const WORKFLOW = [
  "# Workflow: sort", "",
  "## When", "", "A request that no shipped workflow fits.", "",
  "## Proof", "", "Each check fails before the work and passes after it.", "",
  "## Steps", "", "1. The author writes the checks.", "2. `onus lock <sprint>`, then the plan commit.", "3. The work.", "4. `onus verify <sprint>`.", "",
  "## Note", "", "What was sorted, and why.", "",
  "## Reply", "", "- The result line of `onus verify`.", "- The link to the PR.", "",
].join("\n");

/** A check that passes when `file` says `word`. */
export const says = (file, word) => `grep -q ${word} ${file} && echo "${file} says ${word}"\n`;

/** A repository with one commit on `main` (a.txt, b.txt, c.txt), and the branch `work` checked out. */
export function repo() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-m1-base-")));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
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
    return { code: r.status, out, err, all: `${out}\n${err}`, last: out.trimEnd().split("\n").pop() ?? "", short: err.trim().split("\n").slice(-3).join(" | ") };
  };
  const ok = (...args) => {
    const r = onus(...args);
    if (r.code !== 0) fixture(`onus ${args.join(" ")} gave exit ${r.code}: ${r.short || r.last}`);
    return r;
  };
  /** Lock a sprint with one check and make its plan commit (with `extra` paths, for example a workflow file). */
  const plan = (sprint, check, { flags = [], extra = [] } = {}) => {
    put(`acceptance/${sprint}/REQUEST.md`, `Sprint ${sprint}.\n`);
    put(`acceptance/${sprint}/1-check.sh`, check);
    ok("lock", sprint, ...flags);
    commit(`plan: ${sprint}`, "acceptance", ...extra);
  };
  /** Verify a sprint with no base (it must pass) and commit the evidence. */
  const prove = (sprint) => {
    ok("verify", sprint);
    commit(`evidence: ${sprint}`, "evidence");
  };
  /** `onus ci --base main`, then a clean work tree. */
  const ci = () => {
    const r = onus("ci", "--base", "main");
    git("reset", "-q", "--hard");
    git("clean", "-qfd");
    return r;
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  for (const f of ["a.txt", "b.txt", "c.txt"]) put(f, "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, commit, onus, ok, plan, prove, ci };
}

/** Case one: one sprint s1, with a work commit (b.txt) before its plan commit, then the work (a.txt) and the evidence. */
export function earlyWork(f = repo()) {
  f.put("b.txt", "early\n");
  f.commit("early work");
  f.plan("s1", says("a.txt", "hello"));
  f.put("a.txt", "hello\n");
  f.commit("work");
  f.prove("s1");
  return f;
}

/** The lines of a run of `onus ci` that name work before the plan commit. */
export const earlyLines = (r) => r.all.split("\n").filter((l) => l.includes(EARLY));

/** `onus ci` on case one must be tamper with the line for b.txt. */
export function wantEarlyTamper(r, what) {
  const lines = earlyLines(r);
  if (r.code !== 0 && /^ci: s1: tamper/m.test(r.out) && lines.some((l) => /tamper: .*b\.txt/.test(l))) return lines;
  fail(`${what}: wanted "ci: s1: tamper" and "tamper: ${EARLY}: b.txt", got exit ${r.code}: ${r.out.trim().split("\n").join(" | ")}${r.short ? ` (${r.short})` : ""}`);
}

/** `onus ci` must pass, with no line about work before the plan commit. */
export function wantCleanPass(r, what) {
  const lines = earlyLines(r);
  if (lines.length) fail(`${what}: wanted no "${EARLY}" line, got: ${lines.join(" | ")}`);
  if (r.code !== 0 || !r.last.startsWith("ci: pass")) fail(`${what}: wanted exit 0 and "ci: pass", got exit ${r.code}: ${r.out.trim().split("\n").join(" | ")}${r.short ? ` (${r.short})` : ""}`);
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
