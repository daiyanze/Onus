// Shared by the checks of a2-coverage: a sprint in a temporary git
// repository, driven through the CLI only. Steps that need only what `lock`
// and `verify` do today throw a fixture error; COVERAGE.md in the evidence
// and in the result line is the thing under test.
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
export const BYE = 'grep -q bye app.txt && echo "app.txt says bye"\n';

/** The text of a COVERAGE.md: lines that count, among lines that do not. */
export function coverage(notCovered, notVerified) {
  return [
    "# Coverage", "",
    "Notes of the author. This line does not count.", "",
    ...notCovered.map((s) => `- not covered: ${s}`),
    "- covered: this line has another mark and does not count",
    ...notVerified.map((s) => `- not verified: ${s}`),
    "",
  ].join("\n");
}

/** A repository with one commit on `main`, and the branch `work` checked out. */
export function repo() {
  const root = mkdtempSync(join(tmpdir(), "onus-coverage-"));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) broken(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = (r.stdout ?? "").trimEnd();
    return { code: r.status, last: out.split("\n").pop(), stderr: r.stderr ?? "", err: (r.stderr ?? "").trim().split("\n").slice(-3).join(" | ") };
  };
  /** The request, the checks, COVERAGE.md when given, the lock, and the plan commit. */
  const plan = (sprint, checks, cover = null) => {
    put(`acceptance/${sprint}/REQUEST.md`, `Sprint ${sprint}: app.txt holds the word of each check.\n`);
    for (const [name, text] of Object.entries(checks)) put(`acceptance/${sprint}/${name}`, text);
    if (cover !== null) put(`acceptance/${sprint}/COVERAGE.md`, cover);
    const r = onus("lock", sprint);
    if (r.code !== 0) broken(`onus lock ${sprint} gave exit ${r.code}: ${r.err}`);
    commit(`plan: ${sprint}`, "acceptance");
  };
  const work = (text) => { put("app.txt", text); commit("work"); };
  const evidence = (sprint) => {
    const path = join(root, "evidence", `${sprint}.md`);
    if (!existsSync(path)) broken(`onus verify wrote no evidence/${sprint}.md`);
    return readFileSync(path, "utf8");
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, commit, onus, plan, work, evidence };
}

/** `onus verify` must end with this exit code, as it does today. */
export function exits(r, code, what) {
  if (r.code !== code) broken(`${what}: onus verify gave exit ${r.code}, not ${code}: ${r.err}`);
}

/** The part of the evidence above the first heading of a check result. */
export function aboveResults(text) {
  const all = text.split("\n");
  const at = all.findIndex((l) => /^## (Not passed|Passed|Project tests)/.test(l));
  if (at < 0) broken("the evidence has no heading of a check result");
  return all.slice(0, at);
}

/**
 * Sentences that are not above the results with their mark. The mark of a
 * sentence is the last `not covered` or `not verified` at or before it, on its
 * own line or on a line above (a heading for a group of sentences).
 */
export function missingAbove(top, mark, sentences) {
  const marks = /not covered|not verified/gi;
  return sentences.filter((s) => {
    const at = top.findIndex((l) => !l.startsWith(">") && l.includes(s));
    if (at < 0) return true;
    for (let i = at; i >= 0; i--) {
      const before = i === at ? top[i].slice(0, top[i].indexOf(s)) : top[i];
      const found = before.match(marks);
      if (found) return found.pop().toLowerCase() !== mark;
    }
    return true;
  });
}

/** The two counts of a result line, or null: each a number next to its words, both on the same side. */
export function counts(line) {
  const sep = "\\s*[:=]?\\s*";
  const before = [new RegExp(`(\\d+)${sep}not covered`, "i"), new RegExp(`(\\d+)${sep}not verified`, "i")].map((re) => re.exec(line));
  const after = [new RegExp(`not covered${sep}(\\d+)`, "i"), new RegExp(`not verified${sep}(\\d+)`, "i")].map((re) => re.exec(line));
  const got = [before, after].filter((pair) => pair.every(Boolean)).map(([c, v]) => ({ notCovered: Number(c[1]), notVerified: Number(v[1]) }));
  return got.length ? got : null;
}

/** The result line must give these two counts. */
export function wantCounts(r, notCovered, notVerified, what) {
  const got = counts(r.last);
  if (got?.some((g) => g.notCovered === notCovered && g.notVerified === notVerified)) return;
  fail(`${what}: the result line must count ${notCovered} not covered and ${notVerified} not verified, got "${r.last}"`);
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
