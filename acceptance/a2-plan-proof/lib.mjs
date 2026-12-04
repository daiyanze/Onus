// Shared by the checks of a2-plan-proof: fixture branches in a temporary git
// repository, driven through the CLI only. Steps that need only what the
// command does before this sprint (`lock`, `verify`, and the results `ci`
// gave already) end as a fixture error; the proof of the plan commit by
// `onus ci` is the thing under test.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };

/** A temporary directory, removed when the check ends. */
export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-a2-"));
  dirs.push(dir);
  return dir;
}

export const HELLO = 'grep -q hello app.txt && echo "app.txt says hello"\n';
export const BYE = 'grep -q bye app.txt && echo "app.txt says bye"\n';

/** A repository with one commit on `main` (app.txt: "nothing yet"), and the branch `work` checked out. */
export function repo() {
  const root = tmp();
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  /** A clean checkout, as each CI run has. */
  const fresh = () => { git("reset", "-q", "--hard"); git("clean", "-qfd"); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = (r.stdout ?? "").trimEnd().split("\n");
    return { code: r.status, out, last: out[out.length - 1], err: (r.stderr ?? "").trim().split("\n").slice(-3).join(" | ") };
  };
  /** A command of today (`lock`, `verify`) that must give this exit code. */
  const today = (code, ...args) => {
    const r = onus(...args);
    if (r.code !== code) throw new Fixture(`onus ${args.join(" ")} gave exit ${r.code}, not ${code}: ${r.err}`);
    fresh();
  };
  /** The request, one check and the lock, made while the work is not there; nothing is committed. */
  const draft = (sprint, name, text) => {
    put(`acceptance/${sprint}/REQUEST.md`, `Sprint ${sprint}.\n`);
    put(`acceptance/${sprint}/${name}`, text);
    const r = onus("lock", sprint);
    if (r.code !== 0) throw new Fixture(`onus lock ${sprint} gave exit ${r.code}: ${r.err}`);
  };
  /** The plan commit, with acceptance/ alone. */
  const planCommit = (sprint) => commit(`plan: ${sprint}`, "acceptance");
  const plan = (sprint, name, text) => { draft(sprint, name, text); planCommit(sprint); };
  /** Verify passes with no base, and the evidence is committed. */
  const prove = (sprint) => {
    const r = onus("verify", sprint);
    if (r.code !== 0) throw new Fixture(`onus verify ${sprint} gave exit ${r.code}: ${r.err}`);
    commit(`evidence: ${sprint}`, "evidence");
    today(0, "verify", sprint, "--require-evidence");
  };
  /** `onus ci --base main` at a branch, in a clean checkout. */
  const ci = (branch) => {
    git("checkout", "-q", branch);
    const r = onus("ci", "--base", "main");
    fresh();
    return r;
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, commit, fresh, onus, today, draft, planCommit, plan, prove, ci };
}

const shown = (r) => `exit ${r.code} and "${r.last}"${r.err ? ` (${r.err})` : ""}`;
const is = (r, code, word) => r.code === code && r.last.startsWith("ci: ") && r.last.includes(word);

/** A result that `onus ci` gave before this sprint too: when it is not there, the fixture is wrong. */
export function held(r, code, word, what) {
  if (!is(r, code, word)) throw new Fixture(`${what}: this held before the work; wanted exit ${code} and a last line "ci: ${word}", got ${shown(r)}`);
}

/** The new result: this exit code and a last line `ci: ...<word>...`. */
export function want(r, code, word, what) {
  if (!is(r, code, word)) fail(`${what}: wanted exit ${code} and a last line "ci: ${word}", got ${shown(r)}`);
}

/** The line `ci: <sprint>: <result>` of one sprint. */
export function wantLine(r, sprint, result, what) {
  const line = r.out.find((l) => l.startsWith(`ci: ${sprint}: `));
  if (!line || !line.startsWith(`ci: ${sprint}: ${result}`)) fail(`${what}: wanted a line "ci: ${sprint}: ${result}", got "${line ?? "no line for this sprint"}"`);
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
