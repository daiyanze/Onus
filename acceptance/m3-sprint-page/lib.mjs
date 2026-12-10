// Shared by the checks of m3-sprint-page. A fixture git repository in a temporary folder, made real with the CLI:
// branch `main` (the base, with requests of its own when asked), then branch `work` (the sprint branch) that adds
// two or more requests. Each request has tiny .mjs checks that read app.txt; `onus lock <s>` and a plan commit for
// each, one work commit, then the changes that make a form (BLOCKED.md, a changed locked check), and only then
// `onus verify <s>` for each request, so that every evidence file is of the same work state. Then
// `node <repo>/scripts/onus.mjs brief --sprint [--base <ref>]` runs in the fixture and its page is compared, line by
// line, to the pages of the requests (`onus brief <s>` in the same fixture). A step that is not the thing under test
// throws a fixture error (exit 2). Nothing is left behind.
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

/** The four forms of the result of one request, word for word (revision 13, item 1, step 3). */
export const FORMS = {
  safe: "passed, safe to merge",
  look: (n) => `passed, look at ${n} things first`,
  blocked: "blocked, the owner decides",
  tamper: "tamper, do not merge",
};

/** A check of the fixture: it passes when app.txt holds `needs`. */
const checkBody = (needs) => `// level: surface
import { readFileSync } from "node:fs";
if (!readFileSync("app.txt", "utf8").includes(${JSON.stringify(needs)})) { console.log("app.txt lacks ${needs}"); process.exit(1); }
console.log("app.txt has ${needs}");
`;

/**
 * A request of the fixture: { name, kind, coverage, verify }. kind: "safe" (one check that passes), "look" (the same,
 * with the `coverage` lines in COVERAGE.md), "blocked" (a second check that needs "world", which the work lacks, and
 * BLOCKED.md), "tamper" (its locked check is changed after the lock), "fail" (the second check, no BLOCKED.md).
 * verify: false leaves the request with no evidence file.
 */
const want = { safe: "pass", look: "pass", blocked: "blocked", tamper: "tamper", fail: "fail" };

/**
 * The fixture repository. `base`: requests locked and committed on `main` (never verified). `requests`: the requests
 * of the sprint branch `work`, in order. `marks`: { <branch name>: k } makes a branch at the plan commit of the k-th
 * request (1 is the first).
 */
export function sprintRepo({ base = [], requests, marks = {}, oneByOne = false }) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-m3s-")));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env, timeout: 30_000 });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => readFileSync(join(root, file), "utf8");
  const commit = (message) => { git("add", "-A", "--", "."); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}${err}`, short: `${out}${err}`.trim().split("\n").slice(-3).join(" | ") };
  };
  const lock = (q) => {
    put(`acceptance/${q.name}/REQUEST.md`, `Request ${q.name}: app.txt says hello.\n`);
    put(`acceptance/${q.name}/1-hello.mjs`, checkBody(oneByOne ? `hello ${q.name}` : "hello"));
    if (q.kind === "blocked" || q.kind === "fail") put(`acceptance/${q.name}/2-world.mjs`, checkBody("world"));
    if (q.coverage?.length) put(`acceptance/${q.name}/COVERAGE.md`, `# Coverage: ${q.name}\n\n${q.coverage.join("\n")}\n`);
    const l = onus("lock", q.name, "--no-tests");
    if (l.code !== 0) fixture(`onus lock ${q.name}: exit ${l.code}, ${l.short}`);
    commit(`plan: ${q.name}`);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  for (const q of base) lock({ kind: "safe", ...q });
  git("checkout", "-q", "-b", "work");
  const form = (q) => {
    if (q.kind === "blocked") put(`acceptance/${q.name}/BLOCKED.md`, `criterion: 2-world.mjs\nmissing: ${q.missing ?? "a world service that the fixture lacks"}\ntried: a stub\n`);
    if (q.kind === "tamper") put(`acceptance/${q.name}/1-hello.mjs`, `${read(`acceptance/${q.name}/1-hello.mjs`)}// changed after the lock\n`);
  };
  const verify = (q) => {
    const r = onus("verify", q.name);
    const line = r.out.split("\n").find((x) => x.startsWith("verify: ")) ?? "";
    if (!line.startsWith(`verify: ${want[q.kind]}`)) fixture(`onus verify ${q.name}: wanted ${want[q.kind]}; got exit ${r.code}, ${r.short}`);
  };
  if (oneByOne) {
    // As on a real sprint branch: for each request, the lock, the plan commit, its work, `onus verify`, the evidence
    // commit; then the next request. The evidence of each earlier request is of an older work state.
    for (const q of requests) {
      lock(q);
      put("app.txt", `${read("app.txt")}hello ${q.name}\n`);
      put(`work-${q.name}.txt`, `the work of ${q.name}\n`);
      commit(`work: ${q.name}`);
      form(q);
      if (q.verify !== false) verify(q);
      commit(`evidence: ${q.name}`);
    }
  }
  if (!oneByOne) requests.forEach((q, i) => {
    lock(q);
    for (const [name, k] of Object.entries(marks)) if (k === i + 1) git("branch", name);
  });
  if (!oneByOne) {
    put("app.txt", "hello\n");
    commit("work");
    for (const q of requests) form(q);
    for (const q of requests) if (q.verify !== false) verify(q);
  }

  /** The page of one request, `onus brief <s>`: its lines, its form, its "Look at these" and its Next; or its one line. */
  const request = (s) => {
    const r = onus("brief", s);
    const lines = r.out.replace(/\n$/, "").split("\n");
    const part = (name) => {
      const i = lines.indexOf(`## ${name}`);
      if (i < 0) return [];
      const out = [];
      for (const l of lines.slice(i + 1)) { if (l.startsWith("## ")) break; if (l.trim()) out.push(l); }
      return out;
    };
    const form = part("The result and the action").map(norm).find((l) => Object.values(FORMS).includes(l) || /^passed, look at \d+ things first$/.test(l)) ?? null;
    const one = r.all.split("\n").filter((l) => l.trim());
    if (!form) {
      if (r.code === 1 && one.length === 1) return { name: s, page: false, one: one[0] };
      fixture(`onus brief ${s} shows neither a page nor one line (exit ${r.code}): ${r.short}`);
    }
    return { name: s, page: true, lines, form, look: part("Look at these"), next: part("Next")[0] ?? null };
  };
  /** The page of the sprint: `onus brief --sprint ...args`. */
  const sprint = (...args) => {
    const r = onus("brief", "--sprint", ...args);
    const lines = r.out.replace(/\n$/, "").split("\n");
    const shown = lines.map((l, i) => ({ l, i })).filter((x) => x.l.trim() && !/^[\s\-*_=#`>|~]*$/.test(x.l));
    if (!shown.length) fail(`onus brief --sprint ${args.join(" ")} prints no page (exit ${r.code}): ${r.short || "(no output)"}`);
    return { ...r, lines, shown, text: r.out, args };
  };
  return { root, git, put, read, onus, request, sprint };
}

/** A line as a reader reads it: no markdown emphasis or code marks, no list mark or heading mark at the start, no end dot. */
export const norm = (l) => l.replace(/[*`]/g, "").replace(/^[\s#>\-]+/, "").replace(/[\s.]+$/, "");
/** Code points in a line: the mark `…` is one. */
export const len = (l) => [...l].length;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The line `line` of a request page, with `<s>: ` before it, as the reader sees it on the sprint page. */
export const isPrefixed = (pageLine, s, line) => {
  const n = norm(pageLine);
  return n.startsWith(`${s}: `) && norm(n.slice(s.length + 2)) === norm(line);
};
/** The index in the sprint page of the line `line` of the request `s`, with `<s>: ` before it; -1 when it is not there. */
export const findPrefixed = (sp, s, line) => sp.lines.findIndex((l) => isPrefixed(l, s, line));
/** The same, with or without `<s>: ` before it. */
export const findLine = (sp, s, line) => sp.lines.findIndex((l) => isPrefixed(l, s, line) || norm(l) === norm(line));

/** The first line of the sprint page that is not a heading must be `form` word for word, with the count `k` of requests. */
export function hasResult(sp, form, k) {
  const top = sp.shown.find((x) => !x.l.trim().startsWith("#")) ?? sp.shown[0];
  const first = norm(top.l);
  const ok = first.startsWith(form) && new RegExp(`\\b${k} requests?\\b`).test(first.slice(form.length));
  if (!ok) fail(`the result line of the sprint page is "${top.l}"; wanted "${form}" word for word with the count of ${k} requests\n${sp.text}`);
  return top.i;
}

/** One line `<s>: <its form>` for each request of `reqs` (pages of `request`); returns their indexes. */
export function hasRequestLines(sp, reqs) {
  return reqs.map((q) => {
    const i = findPrefixed(sp, q.name, q.form);
    if (i < 0) fail(`the sprint page has no line "${q.name}: ${q.form}"\n${sp.text}`);
    return i;
  });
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
export { esc };

const rgit = (...a) => { const r = spawnSync("git", a, { cwd: ROOT, encoding: "utf8" }); return r.status === 0 ? r.stdout : null; };
/**
 * The span of the sprint in this repository, fixed in history (never a branch name): the base is the parent of the
 * first commit that adds acceptance/m3-sprint-page/LOCK.json, else HEAD; the end is the last commit that touches
 * evidence/m3-sprint-page.md, else null (HEAD with the working tree). `at(file)` reads a file at the end; `was(file)`
 * at the base.
 */
export function span() {
  const first = (rgit("log", "--diff-filter=A", "--format=%H", "--", "acceptance/m3-sprint-page/LOCK.json") ?? "").trim().split("\n").filter(Boolean).pop();
  const base = first ? `${first}^` : "HEAD";
  if (rgit("rev-parse", "--verify", "-q", `${base}^{commit}`) === null) fixture(`the base ${base} is not in this clone`);
  const end = (rgit("log", "-1", "--format=%H", "--", "evidence/m3-sprint-page.md") ?? "").trim() || null;
  const was = (file) => rgit("show", `${base}:${file}`);
  const at = (file) => { if (end) return rgit("show", `${end}:${file}`); try { return readFileSync(join(ROOT, file), "utf8"); } catch { return null; } };
  const list = (rev, dir) => rgit("ls-tree", "-r", "--name-only", rev, "--", dir) ?? "";
  const files = (dir) => {
    if (end) return list(end, dir).split("\n").filter(Boolean);
    const tracked = (rgit("ls-files", "--", dir) ?? "").split("\n");
    const other = (rgit("ls-files", "--others", "--exclude-standard", "--", dir) ?? "").split("\n");
    return [...new Set([...tracked, ...other])].filter(Boolean).filter((f) => { try { readFileSync(join(ROOT, f)); return true; } catch { return false; } });
  };
  return { base, end, was, at, files, baseFiles: (dir) => list(base, dir).split("\n").filter(Boolean) };
}
