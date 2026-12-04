// Shared by the checks of a3-bugfix. Command checks build a temporary git
// repository and drive `onus` there through the CLI only. A step that needs
// only what the command does before this sprint ends as a fixture error
// (exit 2); what `--symptom` adds is the thing under test (exit 1).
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
/** The new behaviour is not there. */
export const fail = (message) => { throw new Missing(message); };
/** Something that held before this sprint does not hold: the fixture is wrong. */
export const broken = (message) => { throw new Fixture(message); };

/** The reported bug of the fixture project: total.txt holds 41, and 42 is right. */
export const SYMPTOM = "total is 41";
/** The check of the bug: its failing output holds the symptom. */
export const TOTAL = 't=$(cat total.txt)\nif [ "$t" = 42 ]; then echo "ok: the sum gives 42"; else echo "FAIL: total is $t, wanted 42"; exit 1; fi\n';
/** A check that never reaches the bug: it fails from a setup error. Its source holds the symptom, its output does not. */
export const SETUP = '# wanted: no line "total is 41" in the report\nif [ ! -f config.json ]; then echo "setup: config.json is missing"; exit 2; fi\nt=$(cat total.txt)\nif [ "$t" = 42 ]; then echo "ok: the sum gives 42"; else echo "FAIL: total is $t, wanted 42"; exit 1; fi\n';

/** A repository with one commit on `main` (total.txt: 41), and the branch `work` checked out. It has no test files. */
export function repo() {
  const root = mkdtempSync(join(tmpdir(), "onus-a3-bugfix-"));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const has = (file) => existsSync(join(root, file));
  const read = (file) => (has(file) ? readFileSync(join(root, file), "utf8") : null);
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = (r.stdout ?? "").trimEnd().split("\n");
    return { code: r.status, out, last: out[out.length - 1], err: (r.stderr ?? "").trim().split("\n").slice(-3).join(" | ") };
  };
  /** The request and the checks of a sprint, not locked. The request does not hold the symptom. */
  const sprint = (name, checks) => {
    put(`acceptance/${name}/REQUEST.md`, `Sprint ${name}: the report gives a wrong sum.\n`);
    for (const [file, text] of Object.entries(checks)) put(`acceptance/${name}/${file}`, text);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("total.txt", "41\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, has, read, commit, onus, sprint };
}

export const shown = (r) => `exit ${r.code}, "${r.last}"${r.err ? ` (${r.err})` : ""}`;

/** The lines of a file of this repository, or null when it is not there. */
export function fileLines(rel) {
  const path = join(ROOT, rel);
  return existsSync(path) ? readFileSync(path, "utf8").trimEnd().split("\n") : null;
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
