// Shared by the checks of void-check. A fixture repository in a temporary folder, driven through the CLI only
// (`node <repo>/scripts/onus.mjs lock|verify|ci|brief ...`): sprint s1 has small .mjs checks that read app.txt.
// Check 1 holds a wrong assertion (app.txt says "pages 26"; the work, rightly, says "pages 25"); check 2 is right
// (app.txt says hello); check 3 holds a second wrong assertion (app.txt says "colour red"). `onus lock s1`, the
// plan commit, the work commit. A voided check that runs appends a line to the file $VC_LOG. A step that is not the
// thing under test throws a fixture error (exit 2). Nothing is left behind.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
export const CLI = join(ROOT, "scripts", "onus.mjs");
export const SPRINT = "void-check";
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_") && k !== "VC_LOG"));
const dirs = [];
process.on("exit", () => { for (const d of dirs.reverse()) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };
export const sha = (text) => createHash("sha256").update(text).digest("hex");

/** A real temporary folder, removed when the check ends. */
export function tmp(prefix = "onus-vc-") {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  dirs.push(dir);
  return dir;
}

/** A check of the fixture: it passes when app.txt holds `needs`. When it runs and $VC_LOG is set, it appends its name there. */
export const checkBody = (level, needs, name = "check") => `// level: ${level}
import { appendFileSync, readFileSync } from "node:fs";
if (process.env.VC_LOG) appendFileSync(process.env.VC_LOG, ${JSON.stringify(name)} + " ran in " + process.cwd() + "\\n");
if (!readFileSync("app.txt", "utf8").includes(${JSON.stringify(needs)})) { console.log("app.txt lacks ${needs}"); process.exit(1); }
console.log("app.txt has ${needs}");
`;

/** The checks of the fixture: 1 and 3 are wrong, 2 is right. */
export const CHECKS = {
  "1-pages.mjs": checkBody("surface", "pages 26", "1-pages.mjs"),
  "2-hello.mjs": checkBody("surface", "hello", "2-hello.mjs"),
  "3-colour.mjs": checkBody("test", "colour red", "3-colour.mjs"),
};

/**
 * A fixture repository on branch `work`: sprint s1 locked with `checks`, the plan commit, then the work commit
 * (app.txt says hello and pages 25). Nothing is verified yet.
 */
export function repo({ checks = CHECKS, work = "hello\npages 25\n" } = {}) {
  const root = tmp();
  const sh = (cmd, args, extra = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: { ...env, ...extra }, timeout: 300_000 });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => { try { return readFileSync(join(root, file), "utf8"); } catch { return null; } };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  /** The CLI with these arguments; `extra` adds variables. */
  const run = (extra, ...args) => {
    const r = sh("node", [CLI, ...args], extra);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`, short: `${out}${err}`.trim().split("\n").slice(-3).join(" | ") };
  };
  const onus = (...args) => run({}, ...args);
  const lockText = () => read("acceptance/s1/LOCK.json");
  const lock = () => JSON.parse(lockText());
  /** `onus lock s1 --void <file> --reason <reason> [--replace <file>]`; it must be taken (exit 0 and the lock changes), else a miss. */
  const voids = (file, reason, replace = null) => {
    const before = lockText();
    const r = onus("lock", "s1", "--void", file, "--reason", reason, ...(replace ? ["--replace", replace] : []));
    if (r.code !== 0) fail(`onus lock s1 --void ${file} --reason "${reason}"${replace ? ` --replace ${replace}` : ""} gave exit ${r.code}: ${r.short}`);
    if (lockText() === before) fail(`onus lock s1 --void ${file} gave exit 0, and LOCK.json did not change`);
    return r;
  };
  /** A refused void: exit not 0, and LOCK.json the same, byte for byte. `what` names the case. */
  const refused = (what, ...args) => {
    const before = lockText();
    const r = onus("lock", "s1", ...args);
    if (r.code === 0) fail(`${what}: onus lock s1 ${args.join(" ")} gave exit 0; it must be refused`);
    if (lockText() !== before) fail(`${what}: onus lock s1 ${args.join(" ")} was refused (exit ${r.code}), and LOCK.json changed`);
    return r;
  };
  /** `onus verify s1`; returns the run and its result line. */
  const verify = (extra = {}) => {
    const r = run(extra, "verify", "s1");
    return { ...r, line: r.out.split("\n").find((x) => x.startsWith("verify: ")) ?? r.short };
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1: app.txt says hello and the count of pages.\n");
  for (const [name, text] of Object.entries(checks)) put(`acceptance/s1/${name}`, text);
  const l = onus("lock", "s1", "--no-tests");
  if (l.code !== 0) fixture(`onus lock s1: exit ${l.code}, ${l.short}`);
  commit("plan: s1", "acceptance");
  put("app.txt", work);
  commit("work");
  return { root, git, put, read, commit, run, onus, lockText, lock, voids, refused, verify };
}

/** The deepest object in `value` that holds the string `text` as one of its own values, with its parent and key. */
export function holder(value, text, parent = null, key = null) {
  if (!value || typeof value !== "object") return null;
  for (const [k, v] of Object.entries(value)) {
    const deeper = holder(v, text, value, k);
    if (deeper) return deeper;
  }
  return Object.values(value).some((v) => v === text) ? { node: value, parent, key } : null;
}

/** The lines of a part `## <name>` (or any heading level) of a markdown text, until the next heading. */
export function part(text, name) {
  const rows = text.split("\n");
  const at = rows.findIndex((l) => new RegExp(`^#+\\s*${name}\\s*$`, "i").test(l.replace(/\*/g, "")));
  if (at < 0) return null;
  const out = [];
  for (const l of rows.slice(at + 1)) { if (/^#+\s/.test(l)) break; if (l.trim()) out.push(l); }
  return out;
}

/** Git in this repository. */
export function git(...args) {
  const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8", env, maxBuffer: 1 << 28 });
  if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr.trim()}`);
  return r.stdout;
}

/**
 * The range of the work: the base is the parent of the first commit that adds acceptance/void-check/LOCK.json
 * (HEAD when there is none yet); the end is the last commit that touches evidence/void-check.md, else null (the work tree).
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
