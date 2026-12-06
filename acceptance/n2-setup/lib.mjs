// Shared by the checks of n2-setup: fixture repositories in a temporary
// folder, driven through the CLI only (`onus lock`, `onus verify`, `onus ci`).
// A step that is not the thing under test throws a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CLI = join(ROOT, "scripts", "onus.mjs");
// No git variables and no ONUS_ROOT of an outer run: the fixture's `onus ci` must set ONUS_ROOT itself.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && k !== "ONUS_ROOT" && !k.startsWith("N2_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** A temporary folder, removed when the check ends. */
export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-n2-"));
  dirs.push(dir);
  return dir;
}

/** The real path of a folder, or the text as it is when the folder is gone. */
export const real = (p) => { try { return realpathSync(p); } catch { return p; } };

/** A check that writes `check <its folder>` to the file $N2_LOG (when set), then passes when `file` says `word`. */
export const logged = (file, word) => `echo "check $PWD" >> "\${N2_LOG:-/dev/null}"\ngrep -q ${word} ${file} && echo "${file} says ${word}"\n`;

/** A repository with one commit on `main` (with the files of `base`), and the branch `work` checked out. */
export function repo({ cli = CLI, base = {} } = {}) {
  const root = real(tmp());
  const sh = (cmd, args, extra = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: { ...env, ...extra } });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const fresh = () => { git("reset", "-q", "--hard"); git("clean", "-qfd"); };
  /** The CLI with these arguments; `extra` adds variables. */
  const run = (extra, ...args) => {
    const r = sh("node", [cli, ...args], extra);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`, last: out.trimEnd().split("\n").pop(), short: err.trim().split("\n").slice(-3).join(" | ") };
  };
  const onus = (...args) => run({}, ...args);
  /** A command that is not under test and must give exit 0. */
  const ok = (...args) => {
    const r = onus(...args);
    if (r.code !== 0) fixture(`onus ${args.join(" ")} gave exit ${r.code}: ${r.short}`);
    return r;
  };
  /** Lock a sprint with these check files (and lock flags), and make its plan commit. */
  const plan = (sprint, files, ...flags) => {
    put(`acceptance/${sprint}/REQUEST.md`, `Sprint ${sprint}.\n`);
    for (const [name, text] of Object.entries(files)) put(`acceptance/${sprint}/${name}`, text);
    ok("lock", sprint, ...flags);
    commit(`plan: ${sprint}`, "acceptance");
  };
  /** Verify each sprint (it must pass) and commit the evidence. */
  const prove = (...sprints) => {
    for (const s of sprints) ok("verify", s, "--base", "main");
    commit(`evidence: ${sprints.join(", ")}`, "evidence");
  };
  /** `onus ci --base main` with these arguments and variables, then a clean work tree. */
  const ci = (extra, ...args) => {
    const r = run(extra, "ci", "--base", "main", ...args);
    fresh();
    return r;
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("a.txt", "nothing yet\n");
  put("b.txt", "nothing yet\n");
  for (const [file, text] of Object.entries(base)) put(file, text);
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, commit, fresh, onus, ok, plan, prove, ci };
}

/** Branch `work`: an honest pull request with sprint s1 (one check), worked and proved. */
export function honest(opts) {
  const f = repo(opts);
  f.plan("s1", { "1-hello.sh": logged("a.txt", "hello") });
  f.put("a.txt", "hello\n");
  f.commit("work");
  f.prove("s1");
  return f;
}

/** The lines of a log file written by a setup or a check. */
export const logLines = (file) => { try { return readFileSync(file, "utf8").split("\n").filter(Boolean); } catch { return []; } };

/** The result of `onus ci` must be this exit code and a last line `ci: <word>...`. */
export function wantCi(r, code, word, what) {
  if (r.code === code && r.last.startsWith(`ci: ${word}`)) return;
  fail(`${what}: wanted exit ${code} and a last line "ci: ${word}...", got exit ${r.code} and "${r.last}"${r.short ? ` (${r.short})` : ""}`);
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
