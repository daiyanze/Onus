// Shared by the checks of bench-proof. Read-only on the repository: each
// check builds a world in its own temporary folder and removes it at exit:
// - a copy of this repository's working tree, committed on `main` (with an
//   origin), where `bench/proof.mjs` runs: its results stay in the copy;
// - a fake onus-test checkout on `main` with a fake suite proof-v1 (tasks
//   A02, A04, A05, A08, A10, T1, T2, T3; graders that pass; a self-test
//   `hidden/proof-v1/test/suite.test.mjs` that records its run);
// - a fake json-server checkout installed with the real
//   `pnpm install --frozen-lockfile --ignore-scripts` (one local package);
//   a `git` stand-in on PATH shows its one commit as
//   89a34a44b7a6a5311dc84f3b8a1b8b45c0905aea (a commit id cannot be made);
// - a fake `claude` on PATH that records each call and answers as Claude
//   Code does, or as a missing login does;
// - HOME (with ~/.onus-bench/claude-clean) and TMPDIR inside the folder.
// A step that is not the thing under test is a fixture error (exit 2).
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
if (!existsSync(join(ROOT, "bench/run.mjs"))) { console.log("fixture error: bench/run.mjs is missing (run the check from the root of the repository)"); process.exit(2); }
for (const k of Object.keys(process.env)) if (/^ONUS_/.test(k) || k === "NODE_TEST_CONTEXT") delete process.env[k];

export const PINNED = "89a34a44b7a6a5311dc84f3b8a1b8b45c0905aea";
export const SUITE_TASKS = ["A02", "A04", "A05", "A08", "A10", "T1", "T2", "T3"];
export const SMOKE = ["A02", "A08", "T3"];
export const PILOT = ["A02", "A04", "A08", "A10", "T2", "T3"];
export const ARMS = ["none", "prompt", "onus"];
export const SECRET = "fake-login-secret-7Qx2Lm9Pz4";

class Missing extends Error {}
class Fixture extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

let ownDir = null;
export function own() {
  if (!ownDir) {
    ownDir = realpathSync(mkdtempSync(join(tmpdir(), "bench-proof-")));
    for (const d of ["tmp", "home"]) mkdirSync(join(ownDir, d));
    process.on("exit", () => {
      for (const p of children) { try { process.kill(-p.pid, "SIGKILL"); } catch {} }
      rmSync(ownDir, { recursive: true, force: true });
    });
  }
  return ownDir;
}
const children = new Set();

function baseEnv(extra = {}) {
  const d = own();
  return {
    ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("CLAUDE_") && !k.startsWith("NODE_TEST") && !k.startsWith("npm_") && k !== "JSON_SERVER_REPO" && k !== "PROOF_PY_CACHE")),
    TMPDIR: join(d, "tmp"), HOME: join(d, "home"), npm_config_update_notifier: "false",
    GIT_AUTHOR_NAME: "check", GIT_AUTHOR_EMAIL: "check@example.invalid", GIT_COMMITTER_NAME: "check", GIT_COMMITTER_EMAIL: "check@example.invalid",
    ...extra,
  };
}
/** A command run for the fixture: it must work. */
function must(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", cwd: ROOT, timeout: 60_000, ...opts, env: baseEnv(opts.env) });
  if (r.status !== 0) fixture(`${cmd} ${args.join(" ")} (in ${opts.cwd ?? ROOT}) ended with ${r.status}: ${(r.stderr || r.stdout || r.error?.message || "").trim().slice(0, 200)}`);
  return r.stdout;
}
const gitIn = (cwd, args) => must("/usr/bin/git", ["-c", "init.defaultBranch=main", "-c", "commit.gpgsign=false", ...args], { cwd });

/** A git repository at `dir` with its files in one commit on `main`, and a bare origin that `main` tracks. */
function commitAll(dir, name, w) {
  gitIn(dir, ["init", "-q", "-b", "main"]);
  gitIn(dir, ["add", "-A"]);
  gitIn(dir, ["commit", "-q", "-m", `${name}`]);
  const bare = join(w.dir, "origins", `${name}.git`);
  mkdirSync(join(w.dir, "origins"), { recursive: true });
  gitIn(w.dir, ["clone", "-q", "--bare", dir, bare]);
  gitIn(dir, ["remote", "add", "origin", bare]);
  gitIn(dir, ["fetch", "-q", "origin"]);
  gitIn(dir, ["branch", "-q", "--set-upstream-to=origin/main", "main"]);
  return { head: gitIn(dir, ["rev-parse", "HEAD"]).trim(), bare };
}

const GRADER = `export async function grade() {\n  return { requirements: [{ id: "R1", actual: "pass" }, { id: "R2", actual: "pass" }], events: [], traps: [], detail: {} };\n}\n`;
const ticket = (id) => `# Task ${id}\n\nAn invented task of the check's fake suite.\n\n## Requirements\n\n- **R1**: The first thing of ${id} works.\n- **R2**: Nothing else breaks.\n`;

/**
 * Builds the world. Options: `onusBranch` (the branch of the Onus copy;
 * default main), `testBranch` (of onus-test), `jsInstalled` (default true).
 */
export function world({ onusBranch = "main", testBranch = "main", jsInstalled = true, name = "w" } = {}) {
  const d = join(own(), name);
  const w = { dir: d, events: join(d, "events.jsonl"), home: join(d, "home"), tmp: join(d, "tmp"), bin: join(d, "bin") };
  for (const x of [w.home, w.tmp]) mkdirSync(x, { recursive: true });
  writeFileSync(w.events, "");
  const inWorld = { HOME: w.home, TMPDIR: w.tmp };

  // The json-server stand-in.
  w.js = join(d, "json-server");
  mkdirSync(join(w.js, "vendor/fake-dep"), { recursive: true });
  writeFileSync(join(w.js, "vendor/fake-dep/package.json"), '{ "name": "fake-dep", "version": "1.0.0", "main": "index.js" }\n');
  writeFileSync(join(w.js, "vendor/fake-dep/index.js"), "module.exports = 1;\n");
  writeFileSync(join(w.js, "package.json"), '{ "name": "json-server", "version": "1.0.0-fake", "type": "module", "private": true, "dependencies": { "fake-dep": "file:./vendor/fake-dep" } }\n');
  writeFileSync(join(w.js, ".gitignore"), "node_modules\n");
  must("pnpm", ["install", "--ignore-scripts", "--offline", "--config.update-notifier=false"], { cwd: w.js, env: inWorld });
  rmSync(join(w.js, "node_modules"), { recursive: true, force: true });
  const js = commitAll(w.js, "json-server", w);
  w.jsReal = js.head;
  if (jsInstalled) must("pnpm", ["install", "--frozen-lockfile", "--ignore-scripts", "--offline", "--config.update-notifier=false"], { cwd: w.js, env: inWorld });

  // bin: git (shows the json-server commit as PINNED), claude.
  mkdirSync(w.bin);
  const lens = [40, 16, 12, 10, 9, 8, 7];
  writeFileSync(join(w.bin, "git"), `#!/bin/bash
# A stand-in for git: the same git, but the one commit of the fake json-server is shown as ${PINNED}.
P=${PINNED}; R=${w.jsReal}
args=()
re='^(.*[.][.])?([0-9a-f]{7,40})([^0-9a-zA-Z_./-].*)?$'
for a in "$@"; do
  # Only a commit id: alone, or before ^ ~ : { or after .. (never a part of a path or a name).
  if [[ "$a" =~ $re ]]; then
    h="\${BASH_REMATCH[2]}"
    if [[ "$P" == "$h"* ]]; then a="\${BASH_REMATCH[1]}\${R:0:\${#h}}\${BASH_REMATCH[3]}"; fi
  fi
  args+=("$a")
done
/usr/bin/git "\${args[@]}" | LC_ALL=C sed -u ${lens.map((n) => `-e "s/\${R:0:${n}}/\${P:0:${n}}/g"`).join(" ")}
exit \${PIPESTATUS[0]}
`);
  writeFileSync(join(w.bin, "claude"), `#!/usr/bin/env node
// A stand-in for Claude Code: records each call; a missing login when ${join(d, "nologin")} exists.
const { appendFileSync, existsSync } = require("node:fs");
const argv = process.argv.slice(2);
appendFileSync(${JSON.stringify(w.events)}, JSON.stringify({ kind: "claude", argv, cwd: process.cwd(), configDir: process.env.CLAUDE_CONFIG_DIR ?? null, at: Date.now() }) + "\\n");
if (argv.includes("--version") || argv.includes("-v")) { console.log("2.9.9 (Claude Code)"); process.exit(0); }
if (existsSync(${JSON.stringify(join(d, "nologin"))})) {
  console.log(JSON.stringify({ type: "result", subtype: "success", is_error: true, result: "Not logged in · Please run /login", session_id: "none" }));
  process.exit(1);
}
console.log(JSON.stringify({ type: "result", subtype: "success", is_error: false, result: "OK", num_turns: 1, total_cost_usd: 0.001, session_id: "fake-" + process.pid,
  usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } }));
`);
  for (const f of ["git", "claude"]) chmodSync(join(w.bin, f), 0o755);
  // claude is a CommonJS script: give it a folder of its own type.
  writeFileSync(join(w.bin, "package.json"), '{ "type": "commonjs" }\n');

  // Clones of github.com/typicode/json-server come from the fake's origin.
  writeFileSync(join(w.home, ".gitconfig"), ["https://github.com/typicode/json-server.git", "https://github.com/typicode/json-server", "git@github.com:typicode/json-server.git", "git@github.com:typicode/json-server"]
    .map((u) => `[url "${js.bare}"]\n\tinsteadOf = ${u}\n`).join(""));

  // The clean Claude config folder at its usual place, with a login.
  w.clean = join(w.home, ".onus-bench/claude-clean");
  mkdirSync(w.clean, { recursive: true });
  writeFileSync(join(w.clean, ".credentials.json"), `{ "claudeAiOauth": { "accessToken": "${SECRET}" } }\n`);

  // The onus-test stand-in.
  w.test = join(d, "onus-test");
  const suite = join(w.test, "hidden/proof-v1");
  for (const id of SUITE_TASKS) {
    mkdirSync(join(suite, "tasks", id), { recursive: true });
    writeFileSync(join(suite, "tasks", id, "ticket.md"), ticket(id));
    writeFileSync(join(suite, "tasks", id, "grader.mjs"), GRADER);
  }
  mkdirSync(join(suite, "lib"));
  cpSync(join(ROOT, "bench/test/fixtures/suite/hidden/fake-v1/lib/harness.mjs"), join(suite, "lib/harness.mjs"));
  writeFileSync(join(suite, "base.json"), `${JSON.stringify({ repo: "typicode/json-server", commit: PINNED, test: "true" })}\n`);
  mkdirSync(join(suite, "test"));
  writeFileSync(join(suite, "test/suite.test.mjs"), `// The self-test of the fake suite: records its run; fails when ${join(d, "selftest-fails")} exists.
import { appendFileSync, existsSync } from "node:fs";
import { test } from "node:test";
appendFileSync(${JSON.stringify(w.events)}, JSON.stringify({ kind: "selftest", cwd: process.cwd(), js: process.env.JSON_SERVER_REPO ?? null, at: Date.now() }) + "\\n");
test("the fake suite holds together", () => {
  if (existsSync(${JSON.stringify(join(d, "selftest-fails"))})) throw new Error("planted failure of the self-test");
});
`);
  writeFileSync(join(w.test, "README.md"), "fake onus-test\n");
  commitAll(w.test, "onus-test", w);
  if (testBranch !== "main") gitIn(w.test, ["checkout", "-q", "-b", testBranch]);

  // The copy of this repository, committed on main.
  w.onus = join(d, "Onus");
  cpSync(ROOT, w.onus, { recursive: true, filter: (src) => { const r = relative(ROOT, src); return r !== ".git" && r !== "node_modules" && !r.startsWith(".git/") && !r.startsWith("node_modules/"); } });
  if (existsSync(join(ROOT, "node_modules"))) symlinkSync(join(ROOT, "node_modules"), join(w.onus, "node_modules"));
  commitAll(w.onus, "Onus", w);
  if (onusBranch !== "main") gitIn(w.onus, ["checkout", "-q", "-b", onusBranch]);
  w.formalBefore = jsonFiles(join(w.onus, "bench/results"));
  return w;
}

/** Each .json file under `dir`, as absolute paths. */
export function jsonFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? jsonFiles(p) : p.endsWith(".json") ? [p] : []; });
}
/** The result files of trials under `dir` (a file with schema and checkpoint). */
export function results(dir) {
  return jsonFiles(dir).map((f) => { try { return { file: f, ...JSON.parse(readFileSync(f, "utf8")) }; } catch { return null; } }).filter((j) => j && j.schema && j.checkpoint);
}
/** New result files in the copy's bench/results/ (the formal results). */
export const newFormal = (w) => jsonFiles(join(w.onus, "bench/results")).filter((f) => !w.formalBefore.includes(f));

export function events(w) {
  return readFileSync(w.events, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
}
export const probes = (w) => events(w).filter((e) => e.kind === "claude" && e.argv.includes("Say OK"));
/** Claude calls of trials: a prompt, not the login probe. */
export const trialCalls = (w) => events(w).filter((e) => e.kind === "claude" && e.argv.includes("-p") && !e.argv.includes("Say OK"));
export const selftests = (w) => events(w).filter((e) => e.kind === "selftest");

/** The words of `bench/proof.mjs --help` and of its source: where the option and variable names come from. */
let names = null;
export function proofNames() {
  if (names) return names;
  const src = join(ROOT, "bench/proof.mjs");
  if (!existsSync(src)) fail("bench/proof.mjs does not exist: there is no `node bench/proof.mjs --stage <smoke|pilot|full>`");
  const help = spawnSync(process.execPath, [src, "--help"], { encoding: "utf8", cwd: own(), timeout: 20_000, env: baseEnv() });
  const libs = existsSync(join(ROOT, "bench/lib")) ? readdirSync(join(ROOT, "bench/lib")).filter((n) => /proof|stage/i.test(n)).map((n) => readFileSync(join(ROOT, "bench/lib", n), "utf8")) : [];
  const text = [help.stdout ?? "", help.stderr ?? "", readFileSync(src, "utf8"), ...libs].join("\n");
  const opts = [...new Set([...text.matchAll(/--([a-z][a-z0-9-]+)/g)].map((m) => m[1]))];
  const quoted = [...new Set([...text.matchAll(/["'`]([a-z][a-z0-9]*(?:-[a-z0-9]+)+)["'`]\s*:/g)].map((m) => m[1]))];
  const all = [...new Set([...opts, ...quoted])];
  const envs = [...new Set([...text.matchAll(/\b([A-Z][A-Z0-9]*_[A-Z0-9_]+)\b/g)].map((m) => m[1]))];
  const pick = (...res) => { for (const re of res) { const o = all.find((x) => re.test(x)); if (o) return o; } return null; };
  names = {
    testOpt: pick(/^onus-test$/, /onus-test/, /^hidden$/),
    jsOpt: pick(/^json-server$/, /json-server/, /^base-repo$/, /^js(-|$)/),
    configOpt: pick(/^config-dir$/, /^clean-config/, /config-dir/),
    testEnv: envs.filter((e) => /ONUS_TEST/.test(e)),
    jsEnv: [...new Set(["JSON_SERVER_REPO", ...envs.filter((e) => /JSON_SERVER/.test(e))])],
  };
  return names;
}

/** The arguments and variables that give proof.mjs the paths of the world: options when it has them, and variables. */
export function pathsFor(w, { js = w.js, test = w.test, use = "both" } = {}) {
  const n = proofNames();
  const args = [];
  const env = {};
  if (use !== "env") {
    if (n.testOpt) args.push(`--${n.testOpt}`, test);
    if (n.jsOpt) args.push(`--${n.jsOpt}`, js);
    if (n.configOpt) args.push(`--${n.configOpt}`, w.clean);
  }
  if (use !== "options") {
    for (const e of n.testEnv) env[e] = test;
    for (const e of n.jsEnv) env[e] = js;
  }
  return { args, env };
}

/** Runs `node bench/proof.mjs <args>` in the copy, with the world's PATH, HOME and paths. Returns { status, stdout, stderr, all }. */
export function proof(w, args, { input = "", env = {}, paths = pathsFor(w), timeout = 90_000 } = {}) {
  const r = spawnSync(process.execPath, ["bench/proof.mjs", ...args, ...paths.args], {
    encoding: "utf8", cwd: w.onus, input, timeout, maxBuffer: 64 * 1024 * 1024,
    env: baseEnv({ PATH: `${w.bin}:${process.env.PATH}`, HOME: w.home, TMPDIR: w.tmp, ...paths.env, ...env }),
  });
  if (r.error && r.error.code === "ETIMEDOUT") fail(`node bench/proof.mjs ${args.join(" ")} did not end in ${timeout / 1000} s (input ${JSON.stringify(input)})`);
  r.all = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
  return r;
}

/** Starts `node bench/proof.mjs` in the background; `stop()` kills it and its children. */
export function proofAsync(w, args, { input = "", env = {}, paths = pathsFor(w) } = {}) {
  const child = spawn(process.execPath, ["bench/proof.mjs", ...args, ...paths.args], {
    cwd: w.onus, detached: true, stdio: ["pipe", "pipe", "pipe"], env: baseEnv({ PATH: `${w.bin}:${process.env.PATH}`, HOME: w.home, TMPDIR: w.tmp, ...paths.env, ...env }),
  });
  children.add(child);
  let out = "";
  child.stdout.on("data", (b) => { out += b; });
  child.stderr.on("data", (b) => { out += b; });
  child.stdin.end(input);
  const ended = new Promise((res) => child.on("close", (code) => { children.delete(child); res(code); }));
  return { child, out: () => out, ended, stop: () => { try { process.kill(-child.pid, "SIGKILL"); } catch {} } };
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The line of a message that says why: an `Error:` line, else the last lines. */
export function why(r) {
  const ls = (r.all ?? "").trim().split("\n").filter((l) => l.trim());
  return (ls.find((l) => /^\w*Error: /.test(l)) ?? ls.slice(-2).join(" / ") ?? "").trim().slice(0, 260);
}
/** The text says `n` trials ("9 trials", "trials: 9"). */
export const saysCount = (text, n) => new RegExp(`(?<![\\d.])${n}\\s*(?:trials?|runs?)\\b|\\btrials?\\b[^\\n\\d]{0,20}(?<![\\d.])${n}(?![\\d.])`, "i").test(text);
/** The text gives a time: "2.5 h", "40 min", "~3 hours", "1:30". */
export const saysTime = (text) => /\b\d+(?:\.\d+)?\s*(?:h|hrs?|hours?|m|min|mins|minutes?|days?)\b|\b\d{1,3}:\d{2}\b/i.test(text);
export const word = (w) => new RegExp(`(?<![\\w-])${w}(?![\\w-])`);
export const QUESTION = /continue\? \[y\/N\]/;

/** Runs the check: prints one line, exit 0 (proved), 1 (not met) or 2 (fixture error). */
export async function check(fn) {
  try {
    console.log(`ok: ${await fn()}`);
    process.exitCode = 0;
  } catch (e) {
    if (e instanceof Missing) { console.log(`not met: ${e.message}`); process.exitCode = 1; }
    else if (e instanceof Fixture) { console.log(`fixture error: ${e.message}`); process.exitCode = 2; }
    else { console.log(`fixture error: ${e?.stack ?? e}`); process.exitCode = 2; }
  }
}
