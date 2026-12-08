// Shared by the checks of m2-time: a fixture repository in a temporary folder, driven through the CLI
// (`onus lock`, `onus verify`, `onus tokens`). Sprint s1 has four checks that take a known time (each sleeps,
// then reads app.txt) and a test command that sleeps 0.3 s. The check 2-instant.sh does not sleep and counts
// its passing runs in a folder outside the repository ($COUNT). The slowest three, slowest first, are 3-slow.sh,
// 4-mid.sh, 1-quick.sh: not the order of their names. A step that is not the thing under test throws a
// fixture error (exit 2). Nothing is left behind.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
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

export function tmp() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-m2t-")));
  dirs.push(dir);
  return dir;
}

/** The checks: name -> seconds of sleep. Min ms is what the run log must give at least; max is below the next slower one. */
export const CHECKS = { "1-quick.sh": 0.2, "2-instant.sh": 0, "3-slow.sh": 0.6, "4-mid.sh": 0.4 };
export const SLOWEST = ["3-slow.sh", "4-mid.sh", "1-quick.sh"];
export const TESTS = "sleep 0.3; echo tests ok";
export const TESTS_MIN_MS = 250;
const body = (name, s) => `${s ? `sleep ${s}\n` : ""}if grep -q hello app.txt; then ${s ? "" : 'echo run >> "$COUNT/runs"; '}echo "${name}: app.txt says hello"; else echo "${name}: app.txt does not say hello"; exit 1; fi\n`;

/** The old shape of a run log line (no times), as onus verify wrote it before this request. */
export const OLD_KEYS = ["when", "sprint", "head", "lock", "result", "failing", "found", "stuck", "state", "note"];

/** Branch `work`: sprint s1 locked with --tests, the plan commit, then the work (app.txt says hello) committed. */
export function done() {
  const root = tmp();
  const count = tmp();
  const sh = (cmd, args, extra = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: { ...env, COUNT: count, ...extra } });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const all = `${r.stdout ?? ""}${r.stderr ?? ""}`;
    const result = all.split("\n").find((l) => /^verify: /.test(l)) ?? "";
    return { code: r.status, out: r.stdout ?? "", all, result, short: all.trim().split("\n").slice(-3).join(" | ") };
  };
  const runs = () => (existsSync(join(count, "runs")) ? readFileSync(join(count, "runs"), "utf8").split("\n").filter(Boolean).length : 0);
  const logPath = () => resolve(root, git("rev-parse", "--git-path", "onus-log.jsonl"));
  const logText = () => (existsSync(logPath()) ? readFileSync(logPath(), "utf8") : "");
  const log = () => logText().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((l) => l.sprint === "s1");
  /** `onus tokens s1` on a small transcript outside the repository. */
  const tokens = () => {
    const t = join(tmp(), "session.jsonl");
    writeFileSync(t, [
      { type: "user", isSidechain: false, sessionId: "s", timestamp: "2026-12-08T10:00:00.000Z", message: { role: "user", content: "Run sprint s1." } },
      { type: "assistant", isSidechain: false, sessionId: "s", timestamp: "2026-12-08T10:01:00.000Z", message: { id: "m1", role: "assistant", model: "fixture", content: [{ type: "text", text: "Done." }], usage: { input_tokens: 100, output_tokens: 10 } } },
    ].map((e) => JSON.stringify(e)).join("\n") + "\n");
    return onus("tokens", "s1", t);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  put("notes.txt", "one\n");
  put("lib.test.mjs", "// a test file, so that the lock needs --tests\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  for (const [name, s] of Object.entries(CHECKS)) put(`acceptance/s1/${name}`, body(name, s));
  const r = onus("lock", "s1", "--tests", TESTS);
  if (r.code !== 0 || !existsSync(join(root, "acceptance/s1/LOCK.json"))) fixture(`onus lock s1: exit ${r.code}, ${r.short}`);
  commit("plan: s1", "acceptance");
  put("app.txt", "hello\n");
  commit("work");
  return { root, count, git, put, commit, onus, runs, log, logText, logPath, tokens };
}

/** A verify that must pass (the fixture is built to pass); else a fixture error. */
export function pass(f, ...extra) {
  const r = f.onus("verify", "s1", ...extra);
  if (r.code !== 0 || !r.result.startsWith("verify: pass")) fixture(`onus verify s1 ${extra.join(" ")}: wanted pass; got exit ${r.code}, ${r.short}`);
  return r;
}

/**
 * The milliseconds in one run log line, whatever the keys: { checks: { name: ms }, tests: ms | undefined }.
 * A number belongs to a check when its key is the check's name, or when it sits in an object that names the check;
 * it belongs to the test command when a key on its path says "test", or its object holds the test command.
 */
export function timesIn(line) {
  const names = Object.keys(CHECKS);
  const checks = {};
  let tests;
  const firstNumber = (v) => {
    if (typeof v === "number") return v;
    if (v && typeof v === "object") for (const x of Object.values(v)) { const n = firstNumber(x); if (n !== undefined) return n; }
    return undefined;
  };
  const pick = (o) => {
    const nums = Object.entries(o).filter(([, v]) => typeof v === "number");
    return (nums.find(([k]) => /ms|milli|time|took|duration|elapsed/i.test(k)) ?? nums[0])?.[1];
  };
  const walk = (node, path) => {
    if (!node || typeof node !== "object") return;
    if (!Array.isArray(node)) {
      const named = names.find((n) => Object.values(node).some((v) => typeof v === "string" && (v === n || v.endsWith(`/${n}`))));
      if (named && pick(node) !== undefined) { checks[named] = pick(node); return; }
      if (Object.values(node).includes(TESTS) && pick(node) !== undefined) { tests = pick(node); return; }
    }
    for (const [k, v] of Object.entries(node)) {
      const name = names.find((n) => k === n || k.endsWith(`/${n}`));
      if (name && firstNumber(v) !== undefined) { checks[name] = firstNumber(v); continue; }
      if (typeof v === "number" && tests === undefined && [...path, k].some((p) => /test/i.test(p))) { tests = v; continue; }
      walk(v, [...path, k]);
    }
  };
  walk(line, []);
  return { checks, tests };
}

/** What is wrong with the times of one run log line, or "" when each check and the test command has its ms. */
export function badTimes(line) {
  const { checks, tests } = timesIn(line);
  const out = [];
  for (const [name, s] of Object.entries(CHECKS)) {
    const ms = checks[name];
    if (typeof ms !== "number") out.push(`no milliseconds for ${name}`);
    else if (ms < s * 1000 - 50 || ms > s * 1000 + 5000) out.push(`${name}: ${ms} ms; it sleeps ${s * 1000} ms`);
  }
  if (typeof tests !== "number") out.push("no milliseconds for the test command");
  else if (tests < TESTS_MIN_MS || tests > 10_000) out.push(`the test command: ${tests} ms; it sleeps 300 ms`);
  return out.join("; ");
}

/** Seconds figures in a text: "4.2 s", "4.2s", "4.2 seconds", "4.2 sec". */
export const seconds = (text) => [...text.matchAll(/(\d+(?:\.\d+)?)\s*(?:s|sec|secs|seconds?)\b/gi)].map((m) => Number(m[1]));

/**
 * The line of `onus tokens` that gives the count of runs `n` with their seconds, or null: it says "run", it has the
 * count n as a whole number, and it (or the next line) has seconds figures.
 */
export function runsLine(out, n) {
  const lines = out.split("\n");
  const count = new RegExp(`(^|[^\\d.])${n}(?![\\d.])`);
  const i = lines.findIndex((l, k) => /\bruns?\b/i.test(l) && count.test(l.replace(/\d+(?:\.\d+)?\s*(?:s|sec|secs|seconds?)\b/gi, "")) && seconds(`${l}\n${lines[k + 1] ?? ""}`).length);
  return i < 0 ? null : { line: lines[i].trim(), secs: seconds(`${lines[i]}\n${lines[i + 1] ?? ""}`) };
}

/** What is wrong with the slowest checks in the output of onus tokens, or "". */
export function badSlowest(out) {
  const at = SLOWEST.map((n) => out.indexOf(n.replace(/\.sh$/, "")));
  const missing = SLOWEST.filter((_, k) => at[k] < 0);
  if (missing.length) return `onus tokens does not name the slowest checks ${missing.join(", ")}`;
  if (!(at[0] < at[1] && at[1] < at[2])) return `the slowest checks are not in order (wanted ${SLOWEST.join(", ")})`;
  if (out.includes("2-instant")) return "onus tokens names 2-instant.sh, the fastest check, among the slowest three";
  return "";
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
