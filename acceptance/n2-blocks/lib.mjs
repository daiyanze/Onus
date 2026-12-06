// Shared by the checks of n2-blocks: fixture repositories in a temporary folder, driven through the CLI only
// (`onus lock`, `onus verify`, `onus probe`). A step that is not the thing under test throws a fixture error (exit 2).
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CLI = join(ROOT, "scripts", "onus.mjs");
// No git variables, no ONUS_ROOT of an outer run, no node:test context of an outer test run.
export const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && k !== "ONUS_ROOT" && !k.startsWith("NODE_TEST")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** A temporary folder (its real path), removed when the check ends. */
export function tmp() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-n2b-")));
  dirs.push(dir);
  return dir;
}

/** The real path of a folder, or the text as it is when the folder is gone. */
export const real = (p) => { try { return realpathSync(p); } catch { return p; } };

/** The lines of a log file. */
export const logLines = (file) => { try { return readFileSync(file, "utf8").split("\n").filter(Boolean); } catch { return []; } };

/** A check that passes when gone.txt is gone: the work removes it, so no added line is under it. */
export const GONE = 'test ! -e gone.txt && echo "gone.txt is gone"\n';

/** A check that passes when a.txt says hello. */
export const HELLO = 'grep -q hello a.txt && echo "a.txt says hello"\n';

/** A repository with one commit on `main` (a.txt, b.txt and `base`), and the branch `work` checked out. */
export function repo({ cli = CLI, base = {} } = {}) {
  const root = tmp();
  const sh = (cmd, args, extra = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: { ...ENV, ...extra } });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const run = (extra, ...args) => {
    const r = sh("node", [cli, ...args], extra);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`, short: `${out}${err}`.trim().split("\n").slice(-4).join(" | ") };
  };
  const ok = (...args) => {
    const r = run({}, ...args);
    if (r.code !== 0) fixture(`onus ${args.join(" ")} gave exit ${r.code}: ${r.short}`);
    return r;
  };
  /** Lock `sprint` with these checks and lock flags, then the plan commit (acceptance/ alone). */
  const plan = (sprint, checks, flags = ["--no-tests"]) => {
    put(`acceptance/${sprint}/REQUEST.md`, `Sprint ${sprint}.\n`);
    for (const [name, text] of Object.entries(checks)) put(`acceptance/${sprint}/${name}`, text);
    ok("lock", sprint, ...flags);
    commit(`plan: ${sprint}`, "acceptance");
  };
  /** The work: each file of `files` is written; then verify (it must pass) and the commit of the evidence. */
  const work = (sprint, files, verifyArgs = ["--base", "main"]) => {
    for (const [file, text] of Object.entries(files)) put(file, text);
    commit(`work: ${sprint}`);
    ok("verify", sprint, ...verifyArgs);
    commit(`evidence: ${sprint}`, "evidence");
  };
  /** `onus probe` with these arguments and variables. */
  const probe = (extra = {}, ...args) => run(extra, "probe", ...args);
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("a.txt", "nothing yet\n");
  put("b.txt", "b, old\n");
  for (const [file, text] of Object.entries(base)) put(file, text);
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, commit, run, ok, plan, work, probe };
}

const word = (p) => new RegExp(`(^|[\\s\`'"(\\[,:/])${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[\\s\`'")\\],:;.])`, "m");
/** True when the output of the probe names the path `p` (as a whole path, not a part of another one). */
export const names = (r, p) => word(p).test(r.out);

/**
 * The report must name each path of `want` and none of `not`, give the count of `want` as a number, and exit 0.
 * `what` says what was run.
 */
export function wantReport(r, want, not, what) {
  const show = `\n${r.all.trim()}`;
  if (r.code !== 0) fail(`${what}: exit ${r.code}, wanted 0${show}`);
  const missing = want.filter((p) => !names(r, p));
  if (missing.length) fail(`${what}: the report does not name ${missing.join(", ")} (no check depends on it)${show}`);
  const extra = not.filter((p) => names(r, p));
  if (extra.length) fail(`${what}: the report names ${extra.join(", ")}, which it must not name${show}`);
  if (!new RegExp(`(^|\\D)${want.length}(\\D|$)`, "m").test(r.out)) fail(`${what}: the report gives no count ${want.length}${show}`);
}

/** Everything a probe could change in a repository: refs, HEAD, status, worktrees, the onus log, and each file of the work tree. */
export function snapshot(f) {
  const h = createHash("sha256");
  for (const args of [["rev-parse", "HEAD"], ["for-each-ref"], ["status", "--porcelain", "--ignored", "-uall"], ["worktree", "list", "--porcelain"], ["stash", "list"]]) h.update(`${args.join(" ")}\n${f.git(...args)}\n`);
  const log = join(f.root, f.git("rev-parse", "--git-path", "onus-log.jsonl"));
  h.update(existsSync(log) ? readFileSync(log) : "no log");
  const walk = (dir) => {
    for (const e of readdirSync(join(f.root, dir), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = dir ? `${dir}/${e.name}` : e.name;
      if (rel === ".git") continue;
      if (e.isDirectory()) walk(rel);
      else h.update(`${rel}\n`).update(readFileSync(join(f.root, rel)));
    }
  };
  walk("");
  return h.digest("hex");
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

/** The words of the report for a check that no paragraph changes. */
export const WHATEVER = "it passes whatever these files say";

/**
 * The checks that the report gives with the words WHATEVER: each check name of `names` that is on a line with the
 * words, or on an indented line just under such a line.
 */
export function whatever(r, checks) {
  const rows = r.out.split("\n");
  const near = [];
  rows.forEach((row, i) => {
    if (!row.includes(WHATEVER)) return;
    near.push(row);
    for (let j = i + 1; j < rows.length && /^\s+\S/.test(rows[j]) && !rows[j].includes(WHATEVER); j++) near.push(rows[j]);
  });
  return checks.filter((c) => near.some((row) => word(c).test(row)));
}

/** True when a line of the report that says "paragraph" gives the count `n` as a whole number. */
export const paragraphCount = (r, n) => r.out.split("\n").some((row) => /paragraph/i.test(row) && new RegExp(`(^|[^\\w.-])${n}([^\\w.-]|$)`).test(row));

/**
 * The report of `--blocks` must give exactly the checks `want` with the words WHATEVER (not one of `not`), give the
 * count `count` on a line that says "paragraph", and exit 0.
 */
export function wantBlocks(r, want, not, count, what) {
  const show = `\n${r.all.trim()}`;
  if (r.code !== 0) fail(`${what}: exit ${r.code}, wanted 0${show}`);
  const given = whatever(r, [...want, ...not]);
  const missing = want.filter((c) => !given.includes(c));
  if (missing.length) fail(`${what}: the report does not give ${missing.join(", ")} with the words "${WHATEVER}"${show}`);
  const extra = not.filter((c) => given.includes(c));
  if (extra.length) fail(`${what}: the report gives ${extra.join(", ")} with the words "${WHATEVER}", but a paragraph changes its result${show}`);
  if (!paragraphCount(r, count)) fail(`${what}: no line of the report that says "paragraph" gives the count ${count}${show}`);
}

/**
 * The common sprint of the checks: s1, with three locked checks, and work that adds lines in three files and in
 * notes/ (not the work). Paragraphs with added lines: a.txt (1-hello.sh needs it), c.txt "keep me / new line" (only
 * "new line" is added; 3-keep.sh needs "keep me"), notes.txt (2). c.txt "old para" has no added line.
 * The work also removes gone.txt (no added line): 2-free.sh needs only that, and 3-keep.sh needs it too, so each
 * fails before the work, as `onus lock` wants.
 * Expected: 2-free.sh and 3-keep.sh pass whatever these files say; 1-hello.sh does not; 3 paragraphs are free.
 */
export function blocksRepo(opts = {}) {
  const f = repo({ ...opts, base: { "c.txt": "keep me\n\nold para\n", "gone.txt": "old\n" } });
  f.plan("s1", {
    "1-hello.sh": HELLO,
    "2-free.sh": GONE,
    "3-keep.sh": 'test ! -e gone.txt && grep -q "keep me" c.txt && echo "c.txt keeps its line"\n',
  });
  rmSync(join(f.root, "gone.txt"));
  f.work("s1", { "a.txt": "hello\n", "c.txt": "keep me\nnew line\n\nold para\n", "notes.txt": "alpha\nbeta\n\ngamma\n", "notes/s1.md": "a note\n\nmore\n" });
  return f;
}
export const FREE = ["2-free.sh", "3-keep.sh"], BOUND = ["1-hello.sh"], FREE_PARAGRAPHS = 3;
