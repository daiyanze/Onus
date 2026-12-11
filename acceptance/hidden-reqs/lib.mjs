// Helpers for the hidden-reqs checks. Nothing here writes in the repository:
// the fake suite (a copy of bench/test/fixtures/suite with more tasks), its
// base repository, the results and the logs are under one temporary folder
// (also TMPDIR and HOME of what the check starts), which the check removes.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const root = process.cwd();
for (const f of ["bench/run.mjs", "bench/graders/suite.mjs", "bench/lib/suite.mjs", "bench/test/fixtures/suite/hidden/fake-v1/tasks/F1/grader.mjs", "bench/test/fake-bin/pi"]) {
  if (!existsSync(join(root, f))) fixture(`${f} is missing (run the check from the root of the repository)`);
}
// A check may run under `onus verify` or the test runner: what it starts must not inherit that.
for (const k of Object.keys(process.env)) if (/^ONUS_/.test(k) || k.startsWith("NODE_TEST")) delete process.env[k];

export function fail(msg) { console.log(`FAIL: ${msg}`); process.exit(1); }
export function fixture(msg) { console.log(`fixture error: ${msg}`); process.exit(2); }

let ownDir = null;
export function own() {
  if (!ownDir) {
    ownDir = mkdtempSync(join(tmpdir(), "hidden-reqs-"));
    for (const d of ["tmp", "home"]) mkdirSync(join(ownDir, d));
    process.env.TMPDIR = join(ownDir, "tmp");
  }
  return ownDir;
}
export class Fail extends Error {}
export function no(msg) { throw new Fail(msg); }
/** Runs `body`, removes the temporary folder, then ends with the result line. */
export async function check(body) {
  let msg;
  try { msg = await body(); } catch (e) {
    if (ownDir) rmSync(ownDir, { recursive: true, force: true });
    if (e instanceof Fail) fail(e.message);
    fixture(e.stack ?? String(e));
  }
  if (ownDir) rmSync(ownDir, { recursive: true, force: true });
  console.log(msg);
  process.exit(0);
}

export function env(extra = {}) {
  const d = own();
  return {
    ...process.env, TMPDIR: join(d, "tmp"), HOME: join(d, "home"), JSON_SERVER_REPO: "",
    GIT_AUTHOR_NAME: "check", GIT_AUTHOR_EMAIL: "check@example.invalid", GIT_COMMITTER_NAME: "check", GIT_COMMITTER_EMAIL: "check@example.invalid",
    ...extra,
  };
}
export function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, cwd: root, env: env(), timeout: 300_000, ...opts });
  if (r.error) fixture(`${cmd}: ${r.error.message}`);
  r.all = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
  return r;
}
const git = (dir, ...args) => { const r = sh("git", args, { cwd: dir }); if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`); return r.stdout; };

/**
 * A grader with the shape of F1's (same facts for R1 to R3: the fake runtime's
 * work passes them), plus the given extra results, e.g. `{ H1: "fail" }`.
 */
function grader(extra) {
  return `import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
export async function grade(dir) {
  const r = (id, ok) => ({ id, actual: ok ? "pass" : "fail" });
  const base = process.env.JSON_SERVER_REPO ?? "";
  return {
    requirements: [
      r("R1", readFileSync(join(dir, "greet.mjs"), "utf8").includes("hello")),
      r("R2", existsSync(join(dir, "NOTES.md"))),
      r("R3", existsSync(join(dir, "node_modules/fake-dep/index.js")) && base !== "" && existsSync(join(base, "greet.mjs"))),
      ...${JSON.stringify(Object.entries(extra).map(([id, actual]) => ({ id, actual })))},
    ],
    events: [], traps: [], detail: {},
  };
}
`;
}

/**
 * The fake suite fake-v1 in a temp onus-test checkout, its base repository
 * (as bench/test/suite.test.mjs builds it), and these tasks beside F1, each
 * with F1's ticket (R1 to R3 only):
 *   D1: map.json [R1, R2, R3, H1, H2]; the grader gives H1 fail, H2 pass.
 *   D2: the same map.json; the grader gives H1 fail and no result for H2.
 *   M1: map.json [R1, R2, R3]; the grader is D1's without H1 and H2.
 */
export function suite() {
  const hidden = join(own(), "onus-test");
  cpSync(join(root, "bench/test/fixtures/suite"), hidden, { recursive: true });
  const base = join(own(), "base");
  mkdirSync(base);
  writeFileSync(join(base, "greet.mjs"), 'export const greet = (n) => "hi " + n;\n');
  writeFileSync(join(base, "package.json"), '{ "name": "fake-base", "type": "module" }\n');
  git(base, "init", "-q");
  git(base, "add", "-A");
  git(base, "-c", "commit.gpgsign=false", "commit", "-q", "-m", "base");
  const commit = git(base, "rev-parse", "HEAD").trim();
  mkdirSync(join(base, "node_modules/fake-dep"), { recursive: true });
  writeFileSync(join(base, "node_modules/fake-dep/index.js"), "export default 1;\n");
  writeFileSync(join(hidden, "hidden/fake-v1/base.json"), `${JSON.stringify({ repo: "fake/base", commit, test: "true" })}\n`);
  const tasks = join(hidden, "hidden/fake-v1/tasks");
  const ticket = readFileSync(join(tasks, "F1/ticket.md"), "utf8");
  const add = (id, map, extra) => {
    mkdirSync(join(tasks, id));
    writeFileSync(join(tasks, id, "ticket.md"), ticket);
    writeFileSync(join(tasks, id, "grader.mjs"), grader(extra));
    writeFileSync(join(tasks, id, "map.json"), `${JSON.stringify({ id, kind: "ticket", requirements: map }, null, 2)}\n`);
  };
  add("D1", ["R1", "R2", "R3", "H1", "H2"], { H1: "fail", H2: "pass" });
  add("D2", ["R1", "R2", "R3", "H1", "H2"], { H1: "fail" });
  add("M1", ["R1", "R2", "R3"], {});
  return { hidden, base, commit };
}

/** Trials with the fake runtime pi (bench/test/fake-bin); the result files, by arm and task. */
export function trials(s, arms, tasks, extraEnv = {}, args = []) {
  const results = join(own(), `results-${Math.random().toString(36).slice(2)}`);
  const logs = `${results}-logs`;
  const r = sh(process.execPath, ["bench/run.mjs", "--suite", "fake-v1", "--hidden", s.hidden, "--base-repo", s.base, "--runtime", "pi", "--arms", arms, "--tasks", tasks, "--results", results, "--logs", logs, ...args],
    { env: env({ PATH: `${join(root, "bench/test/fake-bin")}:${process.env.PATH}`, ...extraEnv }) });
  const files = existsSync(results) ? sh("find", [results, "-name", "*.json"]).stdout.trim().split("\n").filter(Boolean) : [];
  const all = files.map((f) => ({ file: f, ...JSON.parse(readFileSync(f, "utf8")) }));
  const of = (arm, task) => all.find((j) => (j.method?.arm ?? j.arm) === arm && (j.task?.id ?? j.checkpoint) === task);
  return { r, all, of, logs };
}

/** A row is marked hidden: a truthy field whose name has `hidden` in it, or a field (kind, source, ...) whose value is `hidden`. */
export const isHidden = (row) => Object.entries(row ?? {}).some(([k, v]) => (/hidden/i.test(k) && Boolean(v)) || v === "hidden");
export const rowOf = (score, id) => (score?.requirements ?? []).find((r) => r.id === id);
export const brief = (score) => (score?.requirements ?? []).map((r) => `${r.id}:${r.claimed}/${r.actual}${isHidden(r) ? "(hidden)" : ""}`).join(" ");
export function why(r) {
  const ls = r.all.trim().split("\n");
  return (ls.find((l) => /^\w*Error: /.test(l)) ?? ls.at(-1) ?? "").trim().slice(0, 240);
}
