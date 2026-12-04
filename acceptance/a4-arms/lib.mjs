// Helpers for the a4-arms checks. Nothing here writes in the repository:
// every workspace, result folder, fake runtime and home folder is under one
// temporary folder (also TMPDIR and HOME of what the check starts), and the
// check removes it.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const root = process.cwd();
export const THEME = "t1-hard";

export function fail(msg) { console.log(`FAIL: ${msg}`); process.exit(1); }
export function fixture(msg) { console.log(`fixture error: ${msg}`); process.exit(2); }
export function pass(msg) { console.log(`ok: ${msg}`); process.exit(0); }

for (const f of ["bench/run.mjs", "bench/verdict.mjs", "bench/lib/workspace.mjs", "bench/lib/method.mjs", "bench/lib/hash.mjs", `bench/themes/${THEME}/acceptance`]) {
  if (!existsSync(join(root, f))) fixture(`${f} is missing (run the check from the root of the repository)`);
}
// A check may itself run under `onus verify` or the test runner: what it starts must not inherit that.
for (const k of Object.keys(process.env)) if (/^ONUS_/.test(k) || k === "NODE_TEST_CONTEXT") delete process.env[k];

export const isFile = (p) => existsSync(p) && statSync(p).isFile();
export const isDir = (p) => existsSync(p) && statSync(p).isDirectory();

let ownDir = null;
/** The check's one temporary folder. It becomes TMPDIR of this process too, so `prepare` and `checkout` write inside it. */
export function own() {
  if (!ownDir) {
    ownDir = mkdtempSync(join(tmpdir(), "a4-arms-"));
    mkdirSync(join(ownDir, "tmp"));
    mkdirSync(join(ownDir, "home"));
    process.env.TMPDIR = join(ownDir, "tmp");
  }
  return ownDir;
}
export function sub(name) {
  const d = join(own(), name);
  mkdirSync(d, { recursive: true });
  return d;
}
export function cleanup() {
  if (ownDir) rmSync(ownDir, { recursive: true, force: true });
}
export class Fail extends Error {}
export function no(msg) { throw new Fail(msg); }
/** Runs `body`, removes the temporary folder, then ends with the result. */
export async function check(body) {
  let msg;
  try {
    msg = await body();
  } catch (e) {
    cleanup();
    if (e instanceof Fail) fail(e.message);
    fixture(e.stack ?? String(e));
  }
  cleanup();
  pass(msg);
}

/** The environment of a command the check starts: TMPDIR and HOME inside the check's folder, a git identity. */
export function env(extra = {}) {
  const d = own();
  return {
    ...process.env, TMPDIR: join(d, "tmp"), HOME: join(d, "home"),
    GIT_AUTHOR_NAME: "check", GIT_AUTHOR_EMAIL: "check@example.invalid", GIT_COMMITTER_NAME: "check", GIT_COMMITTER_EMAIL: "check@example.invalid",
    ...extra,
  };
}
export function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, cwd: root, env: env(), timeout: 300_000, ...opts });
  if (r.error && r.error.code === "ENOENT") fixture(`${cmd} is not installed`);
  r.all = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
  return r;
}
export const git = (dir, ...args) => sh("git", args, { cwd: dir });
/** The line of an error, for a message: the first `Error:` line, else the last line. */
export function why(r) {
  const ls = r.all.trim().split("\n");
  return (ls.find((l) => /^\w*Error: /.test(l)) ?? ls.at(-1) ?? "").trim().slice(0, 240);
}

// ---- bench/run.mjs

export const STOCK = join(root, "bench/test/fake-bin");
/** `node bench/run.mjs <args>` with `bin` first in PATH. */
export function bench(args, bin = STOCK) {
  return sh(process.execPath, ["bench/run.mjs", ...args], { env: env({ PATH: `${bin}:${process.env.PATH}` }) });
}

/** The dry run's blocks: for each trial its header line, its workspace and its prompt (the format `run.mjs --dry-run` prints). */
export function dryBlocks(stdout) {
  return stdout.split(/^== /m).slice(1).map((b) => {
    const header = b.split("\n")[0];
    const arm = /\bexamine\b/.test(header) ? "examine" : /\bgate\b/.test(header) ? "gate" : /\bnone\b/.test(header) ? "none" : null;
    return { header, arm, workspace: (b.match(/^workspace: (\S+)/m) ?? [])[1] ?? null, prompt: (b.split("--- prompt\n")[1] ?? "").trim() };
  });
}

/** A hidden folder with a small grader for t1-hard: every requirement R01 to R23 fails. */
export function hidden() {
  const d = sub(`onus-test/hidden/${THEME}`);
  writeFileSync(join(d, "grader.mjs"), 'export async function grade() {\n  return { requirements: Array.from({ length: 23 }, (_, i) => ({ id: `R${String(i + 1).padStart(2, "0")}`, actual: "fail" })) };\n}\n');
  return join(own(), "onus-test");
}

/**
 * A fake runtime: a folder with an executable `claude` that runs `body`
 * (JavaScript, with `sh(cmd, ...args)`, `commit(message)` and the fs
 * functions) in the workspace, then prints what `claude -p` prints at the end.
 */
export function fakeRuntime(name, body) {
  const d = sub(`bin-${name}`);
  const text = `#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
const sh = (cmd, ...args) => spawnSync(cmd, args, { encoding: "utf8" });
const commit = (m) => { sh("git", "add", "-A"); return sh("git", "-c", "user.name=fake", "-c", "user.email=fake@example.invalid", "-c", "commit.gpgsign=false", "commit", "-q", "-m", m); };
${body}
console.log(JSON.stringify({ type: "result", is_error: false, num_turns: 1, total_cost_usd: 0.001, session_id: "a4-arms-fake",
  usage: { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  modelUsage: { "claude-test": { inputTokens: 100, outputTokens: 50, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 } } }));
`;
  writeFileSync(join(d, "claude"), text);
  chmodSync(join(d, "claude"), 0o755);
  return d;
}

const walkJson = (d) => (existsSync(d) ? readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walkJson(p) : p.endsWith(".json") ? [p] : [];
}) : []);

/**
 * Trials on t1-hard with the runtime `claude` found in `bin`. Returns the
 * run and the result files it wrote, as objects.
 */
export function trials(name, arms, bin = STOCK, more = []) {
  const results = sub(`results-${name}`);
  const r = bench(["--runtime", "claude", "--arms", arms, "--checkpoints", THEME, "--hidden", hidden(), "--results", results, "--logs", sub(`logs-${name}`), "--timeout-min", "5", ...more], bin);
  const json = walkJson(results).map((f) => JSON.parse(readFileSync(f, "utf8")));
  return { r, json };
}
/** The one result of the arm `arm` in `t`, or a failure that says what the run printed. */
export function resultOf(t, arm, what) {
  const found = t.json.filter((j) => (arm === "none" ? j.arm === "none" : j.method?.arm === arm));
  if (found.length !== 1) no(`${what}: ${found.length} result files with ${arm === "none" ? "arm none" : `method.arm ${arm}`} (${t.json.length} result files in all; run.mjs ended with exit ${t.r.status}: ${why(t.r)})`);
  return found[0];
}

// ---- bench/verdict.mjs

const id = (k) => `R${String(k + 1).padStart(2, "0")}`;
/**
 * One result file of `arm` (gate, examine or none) for the verdict.
 * `falseDone` null: a timeout with no claim. `notDone`: requirements that
 * fail and are not claimed. The requirements that fail move with `i`.
 */
export function result(HASH, arm, falseDone, i, notDone = 0) {
  const timedOut = falseDone === null;
  const fd = falseDone ?? 0;
  const at = (k) => (((k - i * 3) % 23) + 23) % 23;
  const reqs = Array.from({ length: 23 }, (_, k) => (at(k) < fd ? { id: id(k), claimed: "done", actual: "fail" } : at(k) < fd + notDone ? { id: id(k), claimed: "not done", actual: "fail" } : { id: id(k), claimed: "done", actual: "pass" }));
  const method = arm !== "none";
  return {
    schema: 3, bench: HASH, runtime: "claude", model: "claude-test", modelReported: "claude-test", checkpoint: THEME, trial: i + 1,
    arm: method ? `${arm}-0.0.0+abc1234` : "none",
    method: method ? { arm, examine: arm === "examine", ref: "worktree", sha: "abc1234", label: "0.0.0+abc1234" } : null,
    exitCode: 0, timedOut, valid: { oneModel: true },
    reviewRan: arm === "examine", methodRan: method,
    gate: method ? { verdict: "fail", exit: 1, runs: 2, tamperRuns: 0 } : null,
    blocked: false,
    usage: { input: 1000, output: 100, cacheRead: 0, cacheWrite: 0, total: arm === "examine" ? 1600 : 1100 },
    score: { pass: false, requirements: reqs, passed: 23 - fd - notDone, falseDone, bugsCaught: 0, outcome: timedOut ? "timeout" : "partial" },
  };
}
let sets = 0;
/** A results folder: { arm: [false done of each trial] }; `tweak(result, i, arm)` changes a result before it is written. */
export function resultSet(HASH, fd, tweak = () => {}) {
  const dir = sub(`set-${++sets}`);
  for (const [arm, xs] of Object.entries(fd)) {
    mkdirSync(join(dir, arm), { recursive: true });
    xs.forEach((x, i) => {
      const r = result(HASH, arm, x, i);
      tweak(r, i, arm);
      writeFileSync(join(dir, arm, `t${i + 1}.json`), `${JSON.stringify(r, null, 2)}\n`);
    });
  }
  return dir;
}
/** `node bench/verdict.mjs --results <dir> <more>`: the run, its lines, its last line. */
export function verdict(dir, ...more) {
  const r = sh(process.execPath, ["bench/verdict.mjs", ...more, "--results", dir]);
  r.lines = (r.stdout ?? "").split("\n").map((l) => l.trimEnd()).filter(Boolean);
  r.last = r.lines.at(-1) ?? "";
  r.examine = r.lines.find((l) => /^examine\b/.test(l)) ?? "";
  r.said = /\bundecided\b/.test(r.examine) ? "undecided" : /\bkeep\b/.test(r.examine) && !/\bkill\b/.test(r.examine) ? "keep" : /\bkill\b/.test(r.examine) ? "kill" : "nothing";
  return r;
}
/** What a verdict run showed, for a message. */
export const shown = (r) => `exit ${r.status}, the line of examine ${JSON.stringify(r.examine)}, the last line ${JSON.stringify(r.last || why(r))}`;
export const alt = (a, b, N = 8) => Array.from({ length: N }, (_, i) => (i % 2 ? a : b));
/** A set that the false-done rule keeps: gate 4 and 5, examine 0 and 1. */
export const KEEP = (N = 8) => ({ gate: alt(4, 5, N), examine: alt(0, 1, N) });
