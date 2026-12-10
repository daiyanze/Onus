// Shared by the checks of m3-brief. A fixture repository in a temporary folder, made real with the CLI: sprint s1
// has small .mjs checks that read app.txt; `onus lock s1`, the plan commit, the work commit, then `onus verify s1`
// writes the true evidence file and run log line. Then `node <repo>/scripts/onus.mjs brief s1` runs in the fixture,
// and the page on stdout is read as a reader sees it. A step that is not the thing under test throws a fixture error
// (exit 2). Nothing is left behind.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
export const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** The four forms of the result, word for word (revision 13, item 1, step 3). */
export const FORMS = {
  safe: "passed, safe to merge",
  look: (n) => `passed, look at ${n} things first`,
  blocked: "blocked, the owner decides",
  tamper: "tamper, do not merge",
};
/** The parts after part 1, in their order (revision 13, item 1, step 2). */
export const PARTS = ["What changed", "Look at these", "Decided for you", "Next", "Try it"];
const ALL_HEADS = ["The result and the action", ...PARTS];

/** A check of the fixture: it passes when app.txt holds `needs`. */
const checkBody = (level, needs) => `// level: ${level}
import { readFileSync } from "node:fs";
if (!readFileSync("app.txt", "utf8").includes(${JSON.stringify(needs)})) { console.log("app.txt lacks ${needs}"); process.exit(1); }
console.log("app.txt has ${needs}");
`;

/**
 * A fixture repository, branch `work`: sprint s1 locked (with `coverage` lines in COVERAGE.md), the plan commit, the
 * work commit (`work`: file -> text). `checks`: [{ name, level, needs }]. Nothing is verified yet.
 */
export function repo({ checks = [{ name: "1-hello.mjs", level: "surface", needs: "hello" }], coverage = [], work = { "app.txt": "hello\n" }, base = {} } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-m3b-")));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => readFileSync(join(root, file), "utf8");
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}${err}`, short: `${out}${err}`.trim().split("\n").slice(-3).join(" | ") };
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  for (const [f, t] of Object.entries(base)) put(f, t);
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1: app.txt says hello.\n");
  for (const c of checks) put(`acceptance/s1/${c.name}`, checkBody(c.level ?? "surface", c.needs ?? "hello"));
  if (coverage.length) put("acceptance/s1/COVERAGE.md", `# Coverage: s1\n\n${coverage.join("\n")}\n`);
  const l = onus("lock", "s1", "--no-tests");
  if (l.code !== 0) fixture(`onus lock s1: exit ${l.code}, ${l.short}`);
  commit("plan: s1", "acceptance");
  for (const [f, t] of Object.entries(work)) put(f, t);
  commit("work");
  /** `onus verify s1`; it must end with `want` (pass, fail, tamper, blocked), else a fixture error. */
  const verify = (want) => {
    const r = onus("verify", "s1");
    const line = r.out.split("\n").find((x) => x.startsWith("verify: ")) ?? "";
    if (want && !line.startsWith(`verify: ${want}`)) fixture(`onus verify s1: wanted ${want}; got exit ${r.code}, ${r.short}`);
    return r;
  };
  const brief = () => onus("brief", "s1");
  /** The files of the fixture as git sees them, ignored ones too, and the evidence file: to see that brief writes none. */
  const snapshot = () => sh("sh", ["-c", "find . -type f | grep -v '^./.git/index' | sort; cat evidence/s1.md \"$(git rev-parse --git-path onus-log.jsonl)\" 2>/dev/null"]).stdout;
  return { root, git, put, read, commit, onus, verify, brief, snapshot };
}

const headRe = (name) => new RegExp(`^[\\s#*_>]*${name}[*_]*(?:\\s*\\([^)]*\\))?[*_]*(?:\\s*:[*_]*\\s*(.*?))?[\\s*_]*$`);
const empty = (l) => /^[\s\-*_=#`>|~]*$/.test(l);
/** A line with its markdown marks at the two ends taken off. */
export const bare = (l) => l.replace(/^[\s#*_>`\-]+/, "").replace(/[\s*_`.]+$/, "");

/**
 * The page as a reader sees it: `heads` (the part names in the order they show), `body(name)` (the lines of a part
 * that hold text, or null when the part is not shown), `form` (the first line before the parts that is one of the
 * four forms, without its marks), and `lines` (each line of stdout).
 */
export function page(text) {
  const lines = text.replace(/\n$/, "").split("\n");
  const at = [];
  lines.forEach((l, i) => {
    for (const name of ALL_HEADS) {
      const m = headRe(name).exec(l);
      if (m) { at.push({ name, i, rest: m[1] ?? "" }); break; }
    }
  });
  const heads = at.filter((h) => PARTS.includes(h.name)).map((h) => h.name);
  const body = (name) => {
    const k = at.findIndex((h) => h.name === name);
    if (k < 0) return null;
    const end = k + 1 < at.length ? at[k + 1].i : lines.length;
    return [at[k].rest, ...lines.slice(at[k].i + 1, end)].filter((l) => l && !empty(l));
  };
  const first = at.find((h) => PARTS.includes(h.name));
  const before = lines.slice(0, first ? first.i : lines.length).map(bare);
  const all = [FORMS.safe, FORMS.blocked, FORMS.tamper];
  const form = before.find((l) => all.includes(l) || /^passed, look at \d+ things first$/.test(l)) ?? null;
  return { lines, heads, body, form, text };
}

/** The page of `onus brief s1`, from stdout; a fail when there is no page. */
export function pageOf(f) {
  const r = f.brief();
  const p = page(r.out);
  if (!p.form && !p.heads.length) fail(`onus brief s1 shows no page (exit ${r.code}): ${r.short || "(no output)"}`);
  return { ...p, code: r.code, r };
}

/** One part must be shown and must hold a line that includes `text`. */
export function hasLine(p, name, text) {
  const b = p.body(name);
  if (!b) fail(`the page has no part "${name}"; wanted a line with: ${text}\n${p.text}`);
  if (!b.some((l) => l.includes(text))) fail(`the part "${name}" has no line with: ${text}; it has:\n${b.join("\n")}`);
}

/** The form of part 1 must be `want`. */
export function hasForm(p, want) {
  if (p.form !== want) fail(`the result line is ${p.form === null ? "not one of the four forms" : `"${p.form}"`}; wanted "${want}"\n${p.text}`);
}

/** `onus brief s1` must print one line, no page, and end with exit 1. Returns the line. */
export function onePage(f, what) {
  const r = f.brief();
  const out = r.all.split("\n").filter((l) => l.trim());
  if (r.code !== 1) fail(`${what}: onus brief s1 ends with exit ${r.code}, not 1: ${r.short || "(no output)"}`);
  if (out.length !== 1) fail(`${what}: onus brief s1 prints ${out.length} lines, not one:\n${r.all}`);
  const p = page(r.out);
  if (p.form || p.heads.length) fail(`${what}: onus brief s1 prints a page part: ${out[0]}`);
  return out[0];
}

/** Run a check: one line on stdout when it proved something, else what is missing. */
export async function check(fn) {
  try {
    console.log(await fn());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}

/** Code points in a line: the mark `…` is one. */
export const len = (l) => [...l].length;

const rgit = (...a) => { const r = spawnSync("git", a, { cwd: ROOT, encoding: "utf8" }); return r.status === 0 ? r.stdout : null; };
/**
 * The span of the sprint in this repository, fixed in history (never a branch name): the base is the parent of the
 * first commit that adds acceptance/m3-brief/LOCK.json, else HEAD; the end is the last commit that touches
 * evidence/m3-brief.md, else null (HEAD with the working tree). `at(file)` reads a file at the end; `was(file)` at the base.
 */
export function span() {
  const first = (rgit("log", "--diff-filter=A", "--format=%H", "--", "acceptance/m3-brief/LOCK.json") ?? "").trim().split("\n").filter(Boolean).pop();
  const base = first ? `${first}^` : "HEAD";
  if (rgit("rev-parse", "--verify", "-q", `${base}^{commit}`) === null) fixture(`the base ${base} is not in this clone`);
  const end = (rgit("log", "-1", "--format=%H", "--", "evidence/m3-brief.md") ?? "").trim() || null;
  const was = (file) => rgit("show", `${base}:${file}`);
  const at = (file) => { if (end) return rgit("show", `${end}:${file}`); try { return readFileSync(join(ROOT, file), "utf8"); } catch { return null; } };
  const list = (rev, dir) => (rev ? rgit("ls-tree", "-r", "--name-only", rev, "--", dir) ?? "" : null);
  const files = (dir) => {
    if (end) return list(end, dir).split("\n").filter(Boolean);
    const tracked = (rgit("ls-files", "--", dir) ?? "").split("\n");
    const other = (rgit("ls-files", "--others", "--exclude-standard", "--", dir) ?? "").split("\n");
    return [...new Set([...tracked, ...other])].filter(Boolean).filter((f) => { try { readFileSync(join(ROOT, f)); return true; } catch { return false; } });
  };
  return { base, end, was, at, files, baseFiles: (dir) => list(base, dir).split("\n").filter(Boolean) };
}
