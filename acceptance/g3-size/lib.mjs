// Shared by the checks of g3-size: fixture repositories in a temporary folder, driven through the CLI only
// (`onus lock`, `onus verify`). A step that is not the thing under test throws a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CLI = join(ROOT, "scripts", "onus.mjs");
// No git variables, no ONUS_ROOT or ONUS_SPRINT of an outer run, no node:test context of an outer test run.
export const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_") && !k.startsWith("NODE_TEST")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** A temporary folder (its real path), removed when the check ends. */
export function tmp() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-g3z-")));
  dirs.push(dir);
  return dir;
}

const numbered = (n, word) => Array.from({ length: n }, (_, i) => `${word} ${i + 1}`).join("\n") + "\n";
export { numbered };

/**
 * A repository on branch onus/s1, cut from main. README.md on main has 10 lines. The sprint s1 has one check
 * (`test -f src/a.txt`), locked with --no-tests, then the plan commit. Returns helpers to write work and verify.
 */
export function repo() {
  const root = tmp();
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: ENV, maxBuffer: 64 * 1024 * 1024 });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  const run = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`.trim() };
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("README.md", numbered(10, "readme line"));
  commit("base");
  git("checkout", "-q", "-b", "onus/s1");
  put("acceptance/s1/REQUEST.md", "Make src/a.txt.\n");
  put("acceptance/s1/1-file.sh", 'test -f src/a.txt && echo "src/a.txt is there"\n');
  const l = run("lock", "s1", "--no-tests");
  if (l.code !== 0) fixture(`onus lock s1 gave exit ${l.code}: ${l.all}`);
  commit("s1: plan commit");
  const verify = () => run("verify", "s1", "--base", "main");
  const evidence = () => (existsSync(join(root, "evidence/s1.md")) ? readFileSync(join(root, "evidence/s1.md"), "utf8") : "");
  return { root, git, put, commit, run, verify, evidence };
}

// The words or marks that can name each count. The number is taken with the cue nearest to it.
const CUES = {
  added: /\+|\badd(ed|itions?)?\b|\binsert(ed|ions?)?\b/gi,
  removed: /(?<![\w-])-(?=\s*\d)|(?<=\d\s*)-(?![\w-])|\(-\)|−|\bremov(ed|als?)\b|\bdelet(ed|ions?)\b/gi,
  files: /\bfiles?\b/gi,
};

/** The kind of the cue nearest to the number at [start, end) in the line, or null. */
function nearestCue(line, start, end) {
  let best = null;
  for (const [kind, re] of Object.entries(CUES)) {
    for (const m of line.matchAll(re)) {
      const s = m.index, e = m.index + m[0].length;
      const d = e <= start ? start - e : s >= end ? s - end : 0;
      if (!best || d < best.d) best = { kind, d };
    }
  }
  return best && best.d <= 20 ? best.kind : null;
}

/** True when the line gives `n` as the count of kind `kind` (the cue nearest to the number is of that kind). */
function gives(line, kind, n) {
  const forms = [...new Set([String(n), n.toLocaleString("en-US")])].join("|");
  for (const m of line.matchAll(new RegExp(`(?<![\\d.,])(?:${forms})(?![.,]?\\d)`, "g"))) if (nearestCue(line, m.index, m.index + m[0].length) === kind) return true;
  return false;
}

/** The lines of the evidence text that give all three counts. */
export const sizeLines = (text, { added, removed, files }) =>
  text.split("\n").filter((l) => gives(l, "added", added) && gives(l, "removed", removed) && gives(l, "files", files));

/** Lines of the evidence that look like a size line (they have a "files" cue next to a number). For a message. */
export const sizeLike = (text) => text.split("\n").filter((l) => /\d+\s*files?\b|\bfiles?\b\W{0,3}\d/i.test(l) && /\d/.test(l)).slice(0, 3);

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
