// Shared by the checks of real-copy: fixture repositories in a temporary
// folder, driven through the CLI only (`onus lock`, `onus verify`, `onus ci`,
// `onus probe`). Each fixture runs twice: once with the temp folder of the
// machine (on macOS /var is a link to /private/var), and once with TMPDIR set
// to a symbolic link that this file makes, so the link is there on Linux too.
// A step that is not the thing under test throws a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CLI = join(ROOT, "scripts", "onus.mjs");
export const SPRINT = "real-copy";
// No git variables and no ONUS_ROOT of an outer run: the fixture's `onus` must set ONUS_ROOT itself.
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_") && !k.startsWith("RC_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs.reverse()) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** A real temporary folder (no link in its path), removed when the check ends. */
export function tmp(prefix = "onus-rc-") {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  dirs.push(dir);
  return dir;
}

/** A symbolic link to a real temporary folder: a temp folder whose path is not its real path, on any machine. */
export function linkedTmp() {
  const target = tmp("onus-rc-target-");
  const at = join(tmp("onus-rc-link-"), "tmp");
  symlinkSync(target, at, "dir");
  if (realpathSync(at) === at) fixture(`the link ${at} resolves to itself`);
  return at;
}

/** The two temp folders each fixture runs with: the machine's own, and a link. */
export const temps = () => [
  { name: `the temp folder of the machine (${tmpdir()})`, extra: {} },
  { name: "TMPDIR set to a symbolic link", extra: { TMPDIR: linkedTmp() } },
];

/** A setup command that writes `pwd -P` and `pwd` of the copy to the file $RC_LOG (nothing on stdout), then exits 3 (when `when` holds). */
export const setupFails = (when = "true") => `if ${when}; then pwd -P >> "$RC_LOG"; pwd >> "$RC_LOG"; exit 3; fi`;

/** The lines of a log file. */
export const logLines = (file) => { try { return readFileSync(file, "utf8").split("\n").filter(Boolean); } catch { return []; } };

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The copy that a setup ran in must be named in the output by the path that `pwd` gave there.
 * `log` holds `pwd -P` then `pwd` of each run. Returns the line that names it.
 */
export function namesRealCopy(r, log, what) {
  const lines = logLines(log);
  if (lines.length < 2) fail(`${what}: the setup did not run (exit ${r.code}, "${r.last}")`);
  const [physical, plain] = lines;
  if (physical !== plain) fixture(`${what}: in the copy, pwd -P gave ${physical} and pwd gave ${plain}`);
  // The path as a whole token: not a part of a longer path.
  const token = new RegExp(`(^|[^\\w./-])${esc(physical)}($|[^\\w.-]|/(?![\\w.-]))`);
  const named = r.all.split("\n").find((l) => token.test(l));
  if (!named) {
    const said = r.all.split("\n").filter((l) => /\/onus-[\w-]+/.test(l)).map((l) => l.trim()).join(" | ") || r.all.trim().slice(-400);
    fail(`${what}: pwd in the copy gave ${physical}, and no line of the output names that path; the output: ${said}`);
  }
  return named.trim();
}

/** A repository with one commit on `main` (with the files of `base`), and the branch `work` checked out. */
export function repo({ base = {} } = {}) {
  const root = tmp();
  const sh = (cmd, args, extra = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: { ...env, ...extra }, timeout: 300_000 });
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
    const r = sh("node", [CLI, ...args], extra);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`, last: out.trimEnd().split("\n").pop(), short: err.trim().split("\n").slice(-3).join(" | ") };
  };
  const ok = (...args) => {
    const r = run({}, ...args);
    if (r.code !== 0) fixture(`onus ${args.join(" ")} gave exit ${r.code}: ${r.short || r.last}`);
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
  /** The CLI with these arguments and variables, then a clean work tree. */
  const cli = (extra, ...args) => { const r = run(extra, ...args); fresh(); return r; };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("a.txt", "nothing yet\n");
  for (const [file, text] of Object.entries(base)) put(file, text);
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, commit, fresh, run, ok, plan, prove, cli };
}

/** A check of a fixture sprint: passes when `a.txt` says hello. */
export const HELLO = 'grep -q hello a.txt && echo "a.txt says hello"\n';

/** Branch `work`: an honest pull request with sprint s1 (one check), worked and proved. */
export function honest() {
  const f = repo();
  f.plan("s1", { "1-hello.sh": HELLO }, "--no-tests");
  f.put("a.txt", "hello\n");
  f.commit("work");
  f.prove("s1");
  return f;
}

/** Git in this repository. */
export function git(...args) {
  const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8", env, maxBuffer: 1 << 28 });
  if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr.trim()}`);
  return r.stdout;
}

/**
 * The range of the work: the base is the parent of the first commit that adds acceptance/real-copy/LOCK.json
 * (HEAD when there is none yet); the end is the last commit that touches evidence/real-copy.md, else null (HEAD with the working tree).
 */
export function range() {
  const adds = git("log", "--diff-filter=A", "--format=%H", "--", `acceptance/${SPRINT}/LOCK.json`).trim().split("\n").filter(Boolean);
  const first = adds.at(-1);
  const base = first ? git("rev-parse", `${first}^`).trim() : git("rev-parse", "HEAD").trim();
  const end = git("log", "-1", "--format=%H", "--", `evidence/${SPRINT}.md`).trim() || null;
  return { base, end };
}

/** The files that the work changes (added, changed or removed), from the base to the end. */
export function changedFiles({ base, end }) {
  const names = end
    ? git("diff", "--no-renames", "--name-only", base, end)
    : git("diff", "--no-renames", "--name-only", base) + git("ls-files", "-o", "--exclude-standard");
  return [...new Set(names.split("\n").filter(Boolean))];
}

/** A file at a commit (null when it is not there); with no commit, the file of the working tree. */
export function fileAt(rev, path) {
  if (!rev) { try { return readFileSync(join(ROOT, path), "utf8"); } catch { return null; } }
  const r = spawnSync("git", ["show", `${rev}:${path}`], { cwd: ROOT, encoding: "utf8", env, maxBuffer: 1 << 28 });
  return r.status === 0 ? r.stdout : null;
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
