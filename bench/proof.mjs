#!/usr/bin/env node
// One command for a stage of the proof report: preflight, the self-test of the
// stage's tasks, a summary and a question, the trials (bench/run.mjs), the table
// (bench/report.mjs). The stages are data: bench/stages.json. See bench/README.md.
// It never handles a login, a key or a secret: it only asks the clean folder "Say OK".
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { benchHash } from "./lib/hash.mjs";
import { BENCH } from "./lib/workspace.mjs";
import { doneTrials, trialKey } from "./resume.mjs";

const DATA = JSON.parse(readFileSync(join(BENCH, "stages.json"), "utf8"));
const ROOT = resolve(BENCH, "..");
const USAGE = `usage: node bench/proof.mjs --stage <${Object.keys(DATA.stages).join("|")}> [options]

  --stage <name>        the stage; its tasks, arms, trials and results folder are in bench/stages.json
  --onus-test <dir>     the onus-test checkout, on main; default $ONUS_TEST, else ~/src/onus-test
  --json-server <dir>   the json-server checkout at the suite's pinned commit, installed with
                        pnpm install --frozen-lockfile --ignore-scripts; default $JSON_SERVER_REPO,
                        else ~/.onus-bench/json-server-<commit>. When it is not ready, the command
                        prepares its own under ~/.onus-bench/
  --config-dir <dir>    the clean Claude config folder; default ~/.onus-bench/claude-clean
  --model <name>        default ${DATA.model}
  --dry-run             the preflight, the self-test and the summary; no trial
  --yes                 do not ask continue? [y/N]`;

const { values: o } = parseArgs({
  options: {
    stage: { type: "string" }, "onus-test": { type: "string" }, "json-server": { type: "string" }, "config-dir": { type: "string" },
    model: { type: "string", default: DATA.model }, "dry-run": { type: "boolean" }, yes: { type: "boolean" }, help: { type: "boolean" },
  },
});
if (o.help) { console.log(USAGE); process.exit(0); }
const stage = DATA.stages[o.stage];
if (!stage) stop(`--stage: one of ${Object.keys(DATA.stages).join(", ")}\n\n${USAGE}`, 2);

const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...opts });
const tilde = (p) => (p.startsWith("~/") ? join(homedir(), p.slice(2)) : p);
const test = resolve(tilde(o["onus-test"] ?? process.env.ONUS_TEST ?? "~/src/onus-test"));
const clean = resolve(tilde(o["config-dir"] ?? "~/.onus-bench/claude-clean"));

// 1. Preflight: the branches, the json-server checkout, the login.
for (const [what, dir] of [["the Onus checkout", ROOT], ["the onus-test checkout", test]]) {
  if (!existsSync(dir)) stop(`${what}: ${dir} does not exist (--onus-test or ONUS_TEST gives its path)`);
  const branch = sh("git", ["branch", "--show-current"], { cwd: dir }).stdout?.trim();
  if (branch !== "main") stop(`${what} (${dir}) is on ${branch ? `the branch ${branch}` : "no branch"}, not main. Run git switch main && git pull there, then run this command again.`);
}
const baseFile = join(test, "hidden", DATA.suite, "base.json");
if (!existsSync(baseFile)) stop(`${baseFile} does not exist: is ${test} an onus-test checkout with the suite ${DATA.suite}?`);
const base = JSON.parse(readFileSync(baseFile, "utf8"));
const prepared = join(homedir(), ".onus-bench", `json-server-${base.commit.slice(0, 12)}`);
let js = resolve(tilde(o["json-server"] ?? process.env.JSON_SERVER_REPO ?? prepared));
const why = notReady(js);
if (why) {
  console.log(`json-server: ${js}: ${why}. Using ${prepared} in its place.`);
  js = prepared;
  if (notReady(js)) prepare(js);
}
console.log(`json-server: ${js} at ${base.commit}, installed with pnpm`);
probeLogin();

// 2. The self-test: of each task of the stage; of a stage with all tasks, of the whole suite.
const tasks = stage.tasks === "all" ? readdirSync(join(test, "hidden", DATA.suite, "tasks")).sort((a, b) => a.localeCompare(b, "en", { numeric: true })) : stage.tasks;
const lost = tasks.filter((t) => !existsSync(join(test, "hidden", DATA.suite, "tasks", t)));
if (lost.length) stop(`the suite ${DATA.suite} in ${test} has no task ${lost.join(", ")} (bench/stages.json names it)`);
const testDir = join("hidden", DATA.suite, "test");
const files = existsSync(join(test, testDir)) ? readdirSync(join(test, testDir)).filter((f) => f.endsWith(".test.mjs")).map((f) => join(testDir, f)) : [];
if (files.length === 0) stop(`no self-test: ${join(test, testDir)} has no *.test.mjs`);
if (stage.tasks === "all") selftest(files);
else {
  // suite.test.mjs has one test "task <id>" for each task; the other files test the harness and run whole.
  const suiteTest = join(testDir, "suite.test.mjs");
  if (!files.includes(suiteTest)) stop(`no self-test of the tasks: ${join(test, suiteTest)} does not exist`);
  const rest = files.filter((f) => f !== suiteTest);
  if (rest.length) selftest(rest);
  selftest([suiteTest], tasks);
}

// 3. The summary and the question.
const results = join(BENCH, stage.results);
const hash = benchHash();
const done = doneTrials(results, hash);
const total = tasks.length * DATA.arms.length * stage.trials;
let missing = 0;
for (const checkpoint of tasks) for (const kind of DATA.arms) for (let trial = 1; trial <= stage.trials; trial++) {
  if (!done.has(trialKey({ runtime: DATA.runtime, model: o.model, suite: DATA.suite, checkpoint, kind, ref: kind === "onus" ? "worktree" : null, trial }))) missing++;
}
const minutes = Math.ceil(missing / DATA.arms.length) * DATA.minutesPerTrial;
console.log(`
stage ${o.stage}: ${total} trials (${tasks.length} tasks x ${DATA.arms.length} arms x ${stage.trials} trials), suite ${DATA.suite}, bench ${hash}
  tasks: ${tasks.join(", ")}
  arms: ${DATA.arms.join(", ")}
  model: ${o.model}
  options: ${DATA.options.join(" ")}
  results: ${relative(ROOT, results)}/${stage.smoke ? " (smoke: not evidence)" : ""}
  to run: ${missing} trials (${total - missing} have a result of bench ${hash} already)
  time: about ${minutes >= 60 ? `${(minutes / 60).toFixed(1)} h` : `${minutes} min`} (${DATA.minutesPerTrial} min a trial, ${DATA.arms.length} at a time)`);
if (o["dry-run"]) { console.log("dry run: no trial started"); process.exit(0); }
if (!o.yes && !/^y(es)?$/i.test(await ask("continue? [y/N] "))) stop("no trial started");

// 4. The run, by bench/run.mjs; --skip-done keeps the trials that have a result (resume).
const args = ["--runtime", DATA.runtime, "--arms", DATA.arms.join(","), "--suite", DATA.suite, "--tasks", tasks.join(","), "--trials", String(stage.trials),
  "--hidden", test, "--base-repo", js, "--config-dir", clean, "--model", o.model, ...DATA.options, ...(stage.smoke ? ["--smoke"] : []), "--results", results, "--skip-done"];
const ran = sh(process.execPath, [join(BENCH, "run.mjs"), ...args], { cwd: ROOT, stdio: "inherit" });

// 5. The table (bench/report.mjs) and the verdict lines (bench/verdict.mjs) where the stage gives them.
if (existsSync(results)) {
  const table = join(BENCH, stage.table);
  const rep = sh(process.execPath, [join(BENCH, "report.mjs"), "--results", results, "--out", table], { cwd: ROOT, stdio: ["ignore", "pipe", "inherit"] });
  if (rep.status === 0) {
    const lines = readFileSync(table, "utf8").split("\n");
    console.log(`\nresults of bench ${hash} (${relative(ROOT, table)}):`);
    console.log(lines.filter((l) => /^\| (Bench|---) /.test(l) || (l.startsWith("|") && l.includes(hash))).join("\n"));
  }
  if (stage.verdict) sh(process.execPath, [join(BENCH, "verdict.mjs"), ...stage.verdict], { cwd: ROOT, stdio: "inherit" });
}
process.exit(ran.status ?? 1);

/** node --test of `files`; with `only`, of the tests "task <id>" of these ids, and each of them must run. */
function selftest(files, only = null) {
  const dir = only && mkdtempSync(join(tmpdir(), "proof-selftest-"));
  const ran = only && join(dir, "tap");
  const args = ["--test", ...(only ? [`--test-name-pattern=^task (${only.join("|")})( |$)`, "--test-reporter=spec", "--test-reporter-destination=stdout", "--test-reporter=tap", `--test-reporter-destination=${ran}`] : []), ...files];
  console.log(`self-test: node --test ${files.join(" ")}${only ? `, the tasks ${only.join(", ")}` : ""} (in ${test})`);
  const st = sh(process.execPath, args, { cwd: test, stdio: "inherit", env: { ...process.env, JSON_SERVER_REPO: js } });
  const tap = ran && existsSync(ran) ? readFileSync(ran, "utf8") : "";
  if (dir) rmSync(dir, { recursive: true, force: true });
  if (st.status !== 0) stop(`the self-test of ${DATA.suite} failed (exit ${st.status}): no trial started`);
  const unproven = (only ?? []).filter((t) => !new RegExp(`^# Subtest: task ${t}$`, "m").test(tap));
  if (unproven.length) stop(`the self-test of ${DATA.suite} ran no test of the task ${unproven.join(", ")}: no trial started`);
}

/** Why the json-server checkout at `dir` is not ready, or null. */
function notReady(dir) {
  if (!existsSync(join(dir, ".git"))) return "no git checkout";
  const head = sh("git", ["rev-parse", "HEAD"], { cwd: dir }).stdout?.trim();
  if (head !== base.commit) return `at ${head || "no commit"}, not ${base.commit}`;
  // What pnpm install --frozen-lockfile wrote: node_modules made by pnpm, with the direct dependencies of the lockfile.
  const importers = (f) => (existsSync(f) ? readFileSync(f, "utf8").match(/^importers:\n(?:[ \t].*\n|\n)*/m)?.[0] ?? null : null);
  const want = importers(join(dir, "pnpm-lock.yaml"));
  if (!existsSync(join(dir, "node_modules/.modules.yaml")) || !want || importers(join(dir, "node_modules/.pnpm/lock.yaml")) !== want) return "dependencies not installed as pnpm install --frozen-lockfile --ignore-scripts gives them";
  return null;
}

/** Clones the suite's repository into `dir` (when it is not there), checks out the pinned commit and installs with pnpm. */
function prepare(dir) {
  const steps = [
    ...(existsSync(join(dir, ".git")) ? [] : [["git", ["clone", "-q", `https://github.com/${base.repo}`, dir], homedir()]]),
    ["git", ["checkout", "-q", base.commit], dir],
    ["pnpm", ["install", "--frozen-lockfile", "--ignore-scripts"], dir],
  ];
  mkdirSync(join(dir, ".."), { recursive: true });
  for (const [cmd, args, cwd] of steps) {
    console.log(`json-server: ${cmd} ${args.join(" ")}`);
    const r = sh(cmd, args, { cwd, stdio: "inherit" });
    if (r.status !== 0) stop(`json-server: ${cmd} ${args.join(" ")} failed (exit ${r.status ?? r.error?.code}); fix it, or give a ready checkout with --json-server`);
  }
  const still = notReady(dir);
  if (still) stop(`json-server: ${dir}: ${still}, after the preparation`);
}

/** claude -p "Say OK" in the clean folder. The owner logs in himself; this prints the command and stops. */
function probeLogin() {
  const login = `CLAUDE_CONFIG_DIR=${clean} claude`;
  const help = `Log in yourself (bench/README.md, "A clean configuration"), then run this command again:\n  ${existsSync(clean) ? "" : `mkdir -p ${clean} && `}${login}\n(then /login with the subscription account, and /exit)`;
  if (!existsSync(clean)) stop(`the clean Claude config folder ${clean} does not exist.\n${help}`);
  const r = sh("claude", ["-p", "Say OK", "--output-format", "json"], { cwd: homedir(), env: { ...process.env, CLAUDE_CONFIG_DIR: clean }, timeout: 120_000 });
  if (r.error?.code === "ENOENT") stop("claude is not on PATH: install Claude Code first");
  let answer = null;
  try { answer = JSON.parse(r.stdout.trim().split("\n").pop()); } catch {}
  if (answer?.is_error === false) { console.log(`login: ${clean} answers (is_error: false)`); return; }
  const said = String(answer?.result ?? r.stderr ?? "").trim().split("\n")[0].slice(0, 200);
  stop(`the clean Claude config folder ${clean} has no working login${said ? ` (${said})` : ""}.\n${help}`);
}

/** One line from stdin: a terminal or a pipe. No answer (stdin closed) is "". */
function ask(question) {
  return new Promise((res) => {
    process.stdout.write(question);
    const rl = createInterface({ input: process.stdin });
    let answer = "";
    rl.once("line", (l) => { answer = l.trim(); rl.close(); });
    rl.once("close", () => { process.stdout.write("\n"); res(answer); });
  });
}

function stop(message, code = 1) {
  console.error(message);
  process.exit(code);
}
