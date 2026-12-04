// Shared by the checks of a2-no-skip: fixtures in temporary git repositories,
// driven through the CLI only. A step that needs only the behaviour of today
// throws a fixture error (exit 2); a step on the new behaviour is "not met"
// (exit 1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const broken = (message) => { throw new Fixture(message); };

export const HELLO = 'grep -q hello app.txt && echo "app.txt says hello"\n';
/** A project test that passes, at a path that the core takes as a test file. */
export const TEST_PATH = "test/app.test.sh";
export const TEST_TEXT = 'test -f app.txt && echo "app.txt is there"\n';

/**
 * A repository with one commit on `main` (app.txt, and `files`), and the
 * branch `work` checked out.
 */
export function repo(files = {}) {
  const root = mkdtempSync(join(tmpdir(), "onus-a2-"));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const has = (file) => existsSync(join(root, file));
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  /** A clean checkout, as each CI run has. */
  const fresh = () => { git("reset", "-q", "--hard"); git("clean", "-qfd"); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "";
    const errText = r.stderr ?? "";
    return { code: r.status, last: out.trimEnd().split("\n").pop(), all: `${out}\n${errText}`, err: errText.trim().split("\n").slice(-3).join(" | ") };
  };
  /** The request and one check that fails now, not locked. */
  const sprint = (name) => {
    put(`acceptance/${name}/REQUEST.md`, `Sprint ${name}.\n`);
    put(`acceptance/${name}/1-hello.sh`, HELLO);
  };
  /** With today's commands: a sprint planned, worked, proved, evidence committed. */
  const honest = (name, base) => {
    sprint(name);
    let r = onus("lock", name);
    if (r.code !== 0) throw new Fixture(`onus lock ${name} gave exit ${r.code}: ${r.err}`);
    commit(`plan: ${name}`, "acceptance");
    put("app.txt", "hello\n");
    commit("work");
    r = onus("verify", name, "--base", base);
    if (r.code !== 0) throw new Fixture(`onus verify ${name} gave exit ${r.code}: ${r.err}`);
    commit(`evidence: ${name}`, "evidence");
    fresh();
  };
  /** `onus ci` at a branch, in a clean checkout. */
  const ci = (branch, ...args) => {
    git("checkout", "-q", branch);
    const r = onus("ci", ...args);
    fresh();
    return r;
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  for (const [file, text] of Object.entries(files)) put(file, text);
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, has, commit, fresh, onus, sprint, honest, ci };
}

/** True when `onus ci` gave this exit code and a last line `ci: ...<word>...`. */
export const gave = (r, code, word) => r.code === code && (r.last ?? "").startsWith("ci: ") && r.last.includes(word);
export const got = (r) => `exit ${r.code} and "${r.last}"${r.err ? ` (${r.err})` : ""}`;

/** A workflow file as text with the comments taken out, or null. */
export function workflow(name) {
  const path = join(ROOT, ".github", "workflows", name);
  if (!existsSync(path)) return null;
  return readFileSync(path, "utf8").split("\n").filter((l) => !/^\s*#/.test(l)).map((l) => l.replace(/\s+#.*$/, "")).join("\n");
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
