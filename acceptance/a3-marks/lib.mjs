// Shared by the checks of a3-marks: fixtures in temporary git repositories,
// driven through the CLI only. Each fixture is a project with test files at
// its plan commit, a sprint locked with --no-tests, and the work done. A step
// that needs only the behaviour of today is a fixture error (exit 2); a step
// on the new behaviour is "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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

const HELLO = 'grep -q hello app.txt && echo "app.txt says hello"\n';
export const SPRINT = "s1";

/** A test file of the project (the core's TEST_FILE matches the path), with no mark. */
export const TEST = "test/app.test.js";
export const PLAIN = [
  'import { it } from "node:test";',
  'it("adds one", () => {});',
  'it("adds two", () => {});',
  "",
].join("\n");

/**
 * A repository where `files` are committed, then the sprint is locked with
 * --no-tests and its plan commit made (acceptance/ alone), then the work is
 * done and committed. `verify()` runs `onus verify` in it; `change(files)`
 * writes files and commits them, as a writer does after the plan commit.
 */
export function planned(files) {
  const root = mkdtempSync(join(tmpdir(), "onus-a3-"));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const err = (r.stderr ?? "").split("\n").filter((l) => l.trim());
    return { code: r.status, last: (r.stdout ?? "").trimEnd().split("\n").pop(), err, shown: `exit ${r.status}${err.length ? `: ${err.slice(0, 4).join(" | ")}` : ""}` };
  };
  const verify = () => onus("verify", SPRINT);
  const change = (changed, message = "change after the plan commit") => {
    for (const [file, text] of Object.entries(changed)) put(file, text);
    commit(message);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  for (const [file, text] of Object.entries(files)) put(file, text);
  commit("base");
  git("checkout", "-q", "-b", "work");
  put(`acceptance/${SPRINT}/REQUEST.md`, `Sprint ${SPRINT}.\n`);
  put(`acceptance/${SPRINT}/1-hello.sh`, HELLO);
  const r = onus("lock", SPRINT, "--no-tests");
  if (r.code !== 0) throw new Fixture(`onus lock ${SPRINT} --no-tests gave ${r.shown}`);
  commit(`plan: ${SPRINT}`, "acceptance");
  put("app.txt", "hello\n");
  commit("work");
  return { root, verify, change };
}

/** A fixture with no mark in it: verify passes there today, and must before a mark is added. */
export function clean(files) {
  const f = planned(files);
  const r = f.verify();
  if (r.code !== 0) broken(`the work is done and no test file has a mark: onus verify gave ${r.shown}`);
  return f;
}

/** The lines of stderr that name `file`. */
export const naming = (r, file) => r.err.filter((l) => l.includes(file));

/** The new behaviour: verify ends with tamper (exit 2) and a line of stderr names the file and the mark. */
export function wantTamper(r, file, mark, what) {
  if (r.code !== 2) fail(`${what}: wanted tamper (exit 2), got ${r.shown} and "${r.last}"`);
  const named = naming(r, file);
  if (!named.length) fail(`${what}: tamper, but no line of stderr names ${file}: ${r.err.join(" | ")}`);
  if (mark && !named.some((l) => mark.test(l))) fail(`${what}: tamper, but the message does not name the mark (${mark}): ${named.join(" | ")}`);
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
