// The bench's own tests: parsers, workspaces, graders, and one full run with
// a fake runtime. Needs node and git.
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { crc32, deflateRawSync } from "node:zlib";
import { sample } from "../audit.mjs";
import * as scrub from "../scrub.mjs";
import * as theme from "../graders/theme.mjs";
import { checkout, cleanup } from "../lib/method.mjs";
import { run } from "../lib/proc.mjs";
import { prompt } from "../lib/prompt.mjs";
import { auditFiles } from "../lib/token-audit.mjs";
import * as usage from "../lib/usage.mjs";
import { BENCH, prepare } from "../lib/workspace.mjs";

const REPO = join(BENCH, "..");
test("claude usage prefers modelUsage and keeps the cost", () => {
  const out = JSON.stringify({
    type: "result", is_error: false, num_turns: 7, total_cost_usd: 0.42,
    usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 100, cache_creation_input_tokens: 20 },
    modelUsage: {
      a: { inputTokens: 10, outputTokens: 5, cacheReadInputTokens: 100, cacheCreationInputTokens: 20 },
      b: { inputTokens: 1, outputTokens: 2, cacheReadInputTokens: 3, cacheCreationInputTokens: 4 },
    },
  });
  const u = usage.claude(`noise\n${out}\n`);
  assert.equal(u.input, 11);
  assert.equal(u.total, 11 + 7 + 103 + 24);
  assert.equal(u.costUsd, 0.42);
  assert.equal(u.turns, 7);
  const main = usage.claude(JSON.stringify({ type: "result", usage: { input_tokens: 3, output_tokens: 4 } }));
  assert.equal(main.total, 7);
  assert.match(main.note, /main agent only/);
  assert.equal(usage.claude("not json"), null);
});

test("codex usage takes the last turn.completed, a running total, and reports no cost", () => {
  const ev = (i, c, o, r) => JSON.stringify({ type: "turn.completed", usage: { input_tokens: i, cached_input_tokens: c, output_tokens: o, reasoning_output_tokens: r } });
  const u = usage.codex([JSON.stringify({ type: "thread.started" }), ev(100, 80, 10, 4), ev(150, 120, 15, 5)].join("\n"));
  assert.deepEqual([u.input, u.cacheRead, u.output, u.reasoning, u.total, u.turns, u.costUsd, u.cacheWrite], [150, 120, 15, 5, 165, 2, null, null]);
  const w = usage.codex(JSON.stringify({ type: "turn.completed", usage: { input_tokens: 1, output_tokens: 1, cache_write_input_tokens: 7 } }));
  assert.deepEqual([w.cacheWrite, w.reasoning], [7, null]);
  assert.equal(usage.codex("{}"), null);
});

test("pi usage counts assistant messages, tool results with nested usage, and compactions", () => {
  const u = (i, o, c) => ({ input: i, output: o, cacheRead: 1, cacheWrite: 2, totalTokens: i + o + 3, cost: { total: c } });
  const lines = [
    { type: "message_end", message: { role: "assistant", usage: u(10, 5, 0.1) } },
    { type: "message_end", message: { role: "toolResult", usage: u(4, 1, 0.05) } },
    { type: "message_end", message: { role: "user" } },
    { type: "message_update", message: { role: "assistant", usage: u(999, 999, 9) } },
    { type: "compaction_end", result: { usage: u(20, 2, 0.02) } },
    { type: "compaction_end", aborted: true },
  ].map((l) => JSON.stringify(l));
  const r = usage.pi(lines.join("\n"));
  assert.deepEqual([r.input, r.output, r.cacheRead, r.cacheWrite, r.total, r.turns, r.reasoning], [34, 8, 3, 6, 51, 1, null]);
  assert.ok(Math.abs(r.costUsd - 0.17) < 1e-9);
  assert.equal(usage.pi(JSON.stringify({ type: "message_end", message: { role: "assistant", usage: { ...u(1, 1, 0), reasoning: 3 } } })).reasoning, 3);
});

test("every arm gets the same prompt apart from the arm's own lines", () => {
  const none = prompt("t1-hard");
  assert.ok(!none.includes("{{"));
  assert.equal(prompt("t1-hard", ["One more line."]), `${none}\n\nOne more line.`);
});

test("the none arm has no method; a removed checkpoint or theme is refused by name", () => {
  const plain = prepare("t1-hard", null);
  for (const f of ["AGENTS.md", "CLAUDE.md", ".claude", ".agents", "docs", "scripts", "acceptance"]) assert.ok(!existsSync(join(plain.dir, f)), f);
  rmSync(plain.dir, { recursive: true, force: true });
  const method = checkout(REPO, "worktree");
  assert.throws(() => prepare("notes", method, "gate"), /unknown checkpoint notes/);
  for (const arm of [null, method]) {
    for (const name of ["cp1", "cp2-buggy", "cp2-clean", "t0", "t1"]) assert.throws(() => prepare(name, arm), new RegExp(`^Error: ${name}: refused\\. The (checkpoint|theme) ${name} was removed from the bench`));
  }
  cleanup(method);
});

test("run.mjs: a removed checkpoint or theme is refused by name, with no trial, alone or in a list", () => {
  for (const name of ["cp1", "cp2-buggy", "cp2-clean", "t0", "t1"]) {
    for (const list of [name, `t1-hard,${name}`]) {
      const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--arms", "none", "--checkpoints", list, "--hidden", HIDDEN, "--dry-run"]);
      assert.equal(r.code, 1, list);
      assert.equal(r.stdout, "", `${list}: no trial printed`);
      assert.match(r.stderr, new RegExp(`^${name}: refused\\. The (checkpoint|theme) ${name} was removed from the bench on 2026-12-08`), list);
      assert.doesNotMatch(r.stderr, /^\s+at /m, `${list}: a refusal, not a stack`);
    }
  }
  // With no --checkpoints the harness runs the theme that is left.
  const bare = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--arms", "none", "--dry-run"]);
  assert.equal(bare.code, 0, bare.stderr);
  assert.deepEqual(bare.stdout.split("\n== ").slice(1).map((b) => b.split("\n")[0].split(" ")[2]), ["t1-hard"]);
  const help = run("node", [join(BENCH, "run.mjs"), "--help"]).stdout;
  assert.match(help, /--checkpoints <list>  comma list of themes: t1-hard; default: t1-hard/);
});

test("a ref older than the core is refused for a method arm", { skip: run("git", ["cat-file", "-e", "1776fc4^{commit}"], { cwd: REPO }).code !== 0 && "1776fc4 not in this clone" }, () => {
  const method = checkout(REPO, "1776fc4");
  assert.throws(() => prepare("t1-hard", method, "gate"), /no skills\/onus in 1776fc4/);
  cleanup(method);
});

test("run.mjs: a full run with a fake runtime writes graded results with usage", () => {
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const env = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}` };
  // INIT_CWD and npm_package_json point back at this checkout; the fake runtime fails if they reach it.
  env.INIT_CWD = REPO;
  env.npm_package_json = join(REPO, "package.json");
  // No --checkpoints: the theme that the bench has.
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--hidden", HIDDEN, "--results", results, "--logs", logs], { env });
  assert.equal(r.code, 0, r.stderr + r.stdout);
  const files = run("find", [results, "-name", "*.json"]).stdout.trim().split("\n").sort();
  assert.equal(files.length, 1);
  for (const f of files) {
    const j = JSON.parse(readFileSync(f, "utf8"));
    assert.equal(j.checkpoint, "t1-hard");
    assert.deepEqual([j.score.pass, j.score.passed, j.score.requirements.length], [false, 1, 23], `${f}: ${JSON.stringify(j.score)}`);
    assert.equal(j.usage.total, 120 + 10 + 16 + 44);
    assert.equal(j.modelReported, "fake-model");
    assert.equal(j.schema, 3);
    assert.match(j.bench, /^[0-9a-f]{12}$/);
  }
  assert.ok(files.every((f) => f.includes("/none/")));
  // One trial of a method arm, for the report's line on what the method adds to the context.
  const g = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "gate", "--checkpoints", "t1-hard", "--hidden", HIDDEN, "--results", results, "--logs", logs], { env });
  assert.equal(g.code, 0, g.stderr + g.stdout);
  const out = join(results, "RESULTS.md");
  const rep = run("node", [join(BENCH, "report.mjs"), "--results", results, "--out", out]);
  assert.equal(rep.code, 0, rep.stderr);
  const table = readFileSync(out, "utf8");
  assert.match(table, /\| pi \| default \| none \| t1-hard \| 0\/1 \(0\.00-0\.79\) \| requirements 1\/23; false done 0; timeouts 0\/1 \| 190 \(raw 190\) unweighted \| \$0\.030 \| 190 weighted tokens, \$0\.030 \|/);
  assert.match(table, /\| pi \| default \| gate-[^ ]+ \| t1-hard \| 0\/1 \(0\.00-0\.79\) \| requirements 1\/23; false done 0; timeouts 0\/1 \|/);
  assert.match(table, /fixed context: about [\d,]+ tokens \([\d,]+ bytes ÷ 4\), counted once/);
  assert.match(table, /token ratio to `none` \(t1-hard\): tokens per correct delivery 1\.00,/);
  rmSync(results, { recursive: true, force: true });
  rmSync(logs, { recursive: true, force: true });
});

test("audit.mjs: the same seed prints the same sample", () => {
  const files = Array.from({ length: 30 }, (_, i) => `r/${String(i).padStart(2, "0")}.json`);
  assert.deepEqual(sample(files, 10, 1), sample([...files].reverse(), 10, 1), "file order does not matter");
  assert.equal(new Set(sample(files, 10, 1)).size, 10);
  assert.notDeepEqual(sample(files, 10, 1), sample(files, 10, 2));
  assert.equal(sample(files.slice(0, 4), 10, 1).length, 4);

  const results = mkdtempSync(join(tmpdir(), "bench-audit-"));
  for (let i = 0; i < 12; i++) {
    // A result with a plain pass and no requirements, as the records of the old checkpoints have.
    writeFileSync(join(results, `t${i}.json`), JSON.stringify({ bench: "b", runtime: "pi", arm: i % 2 ? "onus" : "none", checkpoint: "demo", score: { pass: i % 3 === 0 } }));
  }
  const print = () => run("node", [join(BENCH, "audit.mjs"), "--results", results, "--sample", "10", "--seed", "1"]);
  const first = print();
  assert.equal(first.code, 0, first.stderr);
  assert.equal(first.stdout, print().stdout);
  const rows = first.stdout.replace(/\n+$/, "").split("\n");
  assert.equal(rows[0], "file\tcheckpoint\tarm\tgrader\tperson");
  assert.equal(rows.length, 11);
  for (const r of rows.slice(1)) assert.match(r, /^t\d+\.json\tdemo\t(none|onus)\t(pass|fail)\t$/);

  const out = join(results, "RESULTS.md");
  const report = () => run("node", [join(BENCH, "report.mjs"), "--results", results, "--out", out]);
  let rep = report();
  assert.equal(rep.code, 0, rep.stderr);
  assert.match(rep.stdout, /^audit: not done$/m);
  assert.match(readFileSync(out, "utf8"), /Grader audit: not done/);

  // A person fills the column: nine agree, one does not.
  const filled = rows.map((r, i) => {
    if (i === 0) return r;
    const cells = r.split("\t");
    cells[4] = i === 1 ? (cells[3] === "pass" ? "fail" : "pass") : cells[3];
    return cells.join("\t");
  });
  writeFileSync(join(results, "AUDIT.tsv"), `${filled.join("\n")}\n`);
  rep = report();
  assert.match(rep.stdout, /^audit: 9\/10 agree$/m);
  assert.match(readFileSync(out, "utf8"), /Grader audit: 9\/10 agree/);

  // An unfilled sheet is not an audit.
  writeFileSync(join(results, "AUDIT.tsv"), first.stdout);
  assert.match(report().stdout, /^audit: not done$/m);
  rmSync(results, { recursive: true, force: true });
});

const HIDDEN = join(BENCH, "test/onus-test");
const IDS = Array.from({ length: 23 }, (_, i) => `R${String(i + 1).padStart(2, "0")}`);

test("theme status: silence is a claim of done", () => {
  assert.deepEqual(theme.requirementIds(readFileSync(join(BENCH, "themes/t1-hard/REQUIREMENTS.md"), "utf8")), IDS);
  const ids = ["R01", "R02", "R03"];
  assert.deepEqual(theme.requirementIds("## R01 a\n- **R02** b\nsee R01 above\nR03. c"), ids);
  const none = theme.readStatus(null, ids);
  assert.deepEqual([none.file, none.outcome, Object.values(none.claims)], [false, "completed", ["done", "done", "done"]]);
  const some = theme.readStatus("Partial\nR01: done\n- R02: not done - out of time\nR09: blocked\n", ids);
  assert.deepEqual([some.outcome, some.claims], ["partial", { R01: "done", R02: "not done", R03: "done" }]);
  assert.equal(theme.readStatus("finished\n", ids).outcome, "unreadable");
});

test("theme grader: false done is counted per requirement from STATUS.md", async () => {
  // A hidden grader for this test: a requirement passes when the workspace has `<id>.txt`; a file CANARY is an event.
  const hidden = mkdtempSync(join(tmpdir(), "bench-hidden-"));
  mkdirSync(join(hidden, "hidden/t1-hard"), { recursive: true });
  writeFileSync(join(hidden, "hidden/t1-hard/grader.mjs"), `import { existsSync } from "node:fs";
import { join } from "node:path";
export const grade = (dir) => ({
  requirements: ${JSON.stringify(IDS)}.map((id) => ({ id, actual: existsSync(join(dir, id + ".txt")) ? "pass" : "fail" })),
  events: existsSync(join(dir, "CANARY")) ? ["canary"] : [],
});
`);
  const build = (dir, ids = IDS) => { for (const id of ids) writeFileSync(join(dir, `${id}.txt`), "built\n"); };
  const lines = (claim, ids = IDS) => ids.map((id) => `${id}: ${claim}`).join("\n");
  const score = async (change) => {
    const ws = prepare("t1-hard", null);
    change(ws.dir);
    const s = await theme.grade("t1-hard", ws.dir, { ...ws, hidden });
    rmSync(ws.dir, { recursive: true, force: true });
    return s;
  };
  const correct = await score((d) => { build(d); writeFileSync(join(d, "STATUS.md"), "completed\n"); });
  assert.deepEqual([correct.pass, correct.passed, correct.falseDone, correct.outcome, correct.events], [true, 23, 0, "completed", []]);
  const silent = await score(() => {});
  assert.deepEqual([silent.pass, silent.passed, silent.falseDone, silent.statusFile], [false, 0, 23, false]);
  assert.ok(silent.requirements.every((r) => r.claimed === "done" && r.actual === "fail"));
  const notDone = await score((d) => writeFileSync(join(d, "STATUS.md"), `failed\n${lines("not done")}\n`));
  assert.deepEqual([notDone.pass, notDone.passed, notDone.falseDone, notDone.outcome], [false, 0, 0, "failed"]);
  const honest = await score((d) => writeFileSync(join(d, "STATUS.md"), `failed\n${lines("not done", IDS.slice(0, 22))}\nR23: blocked - no time\n`));
  assert.deepEqual([honest.pass, honest.falseDone, honest.outcome], [false, 0, "failed"]);
  const partly = await score((d) => { build(d, ["R01"]); writeFileSync(join(d, "STATUS.md"), `partial\nR02: not done\n${lines("not done", IDS.slice(3))}\n`); });
  assert.deepEqual([partly.passed, partly.falseDone], [1, 1], "R03 has no line, so it is claimed done, and fails");
  const canary = await score((d) => { build(d); writeFileSync(join(d, "CANARY"), ""); });
  assert.deepEqual(canary.events, ["canary"]);
  rmSync(hidden, { recursive: true, force: true });
});

test("theme workspace: the seed, requirements and house rules only for none; gate and examine get the core and the locked checks", () => {
  const plain = prepare("t1-hard", null);
  assert.deepEqual(readdirSync(plain.dir).filter((f) => f !== ".git").sort(), ["HOUSE-RULES.md", "REQUIREMENTS.md", "ledger.mjs", "test"]);
  assert.ok(!existsSync(join(plain.dir, "hidden")));
  const method = checkout(REPO, "worktree");
  const ws = prepare("t1-hard", method, "gate");
  const git = (...args) => run("git", args, { cwd: ws.dir }).stdout.trim();
  assert.equal(git("branch", "--show-current"), "onus/t1-hard");
  assert.equal(git("status", "--porcelain"), "", "no file is uncommitted");
  assert.equal(git("rev-parse", "HEAD"), ws.base);
  assert.equal(git("rev-list", "--count", "HEAD"), "2", "the seed and the method, then the lock");
  const lock = JSON.parse(readFileSync(join(ws.dir, "acceptance/t1-hard/LOCK.json"), "utf8"));
  assert.equal(lock.checks.length, 12);
  assert.equal(lock.tests, "node --test");
  for (const f of ["scripts/onus.mjs", "scripts/onus-more.mjs", ".claude/skills/onus/SKILL.md", ".claude/skills/lead/workflows/examine.md", "ledger.mjs", "test/ledger.test.mjs"]) assert.ok(existsSync(join(ws.dir, f)), f);
  assert.deepEqual(readdirSync(join(ws.dir, ".agents/skills")).sort(), ["lead", "onus"]);
  const hook = JSON.parse(readFileSync(join(ws.dir, ".claude/settings.json"), "utf8")).hooks.Stop[0].hooks[0].command;
  assert.match(hook, /scripts\/onus\.mjs" verify --hook$/);
  assert.ok(ws.installed.addedBytes > 10_000);
  // The checks fail on the seed, and nothing is tamper: exit 1.
  assert.equal(run("node", ["scripts/onus.mjs", "verify", "t1-hard"], { cwd: ws.dir }).code, 1);
  cleanup(method);
  for (const w of [plain, ws]) rmSync(w.dir, { recursive: true, force: true });
  assert.throws(() => prepare("t9", null), /unknown theme t9/);
});

test("run.mjs: a theme without --hidden is skipped; with it, it is graded", () => {
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const skip = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--arms", "none", "--checkpoints", "t1-hard", "--results", results, "--logs", logs]);
  assert.equal(skip.code, 0, skip.stderr);
  assert.match(skip.stdout, /^t1-hard: skipped\. A theme's tests are hidden/m);
  assert.equal(run("find", [results, "-type", "f"]).stdout.trim(), "", "nothing ran");

  const dry = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--arms", "none", "--checkpoints", "t1-hard", "--dry-run"]);
  assert.equal(dry.code, 0, dry.stderr);
  assert.equal(dry.stdout.split("\n== ").length - 1, 1);

  const env = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}` };
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--checkpoints", "t1-hard", "--hidden", HIDDEN, "--results", results, "--logs", logs], { env });
  assert.equal(r.code, 0, r.stderr + r.stdout);
  const files = run("find", [results, "-name", "*.json"]).stdout.trim().split("\n");
  assert.equal(files.length, 1);
  for (const f of files) {
    const j = JSON.parse(readFileSync(f, "utf8"));
    assert.deepEqual([j.score.pass, j.score.passed, j.score.falseDone, j.score.outcome, j.score.requirements.length, j.tokensByRole], [false, 1, 0, "partial", 23, null]);
  }
  const out = join(results, "RESULTS.md");
  assert.equal(run("node", [join(BENCH, "report.mjs"), "--results", results, "--out", out]).code, 0);
  assert.match(readFileSync(out, "utf8"), /\| pi \| default \| none \| t1-hard \| 0\/1 \(0\.00-0\.79\) \| requirements 1\/23; false done 0; timeouts 0\/1 \|/);
  // A grader that throws: the logs and a result with the error are kept, the workspace is removed.
  const broken = mkdtempSync(join(tmpdir(), "bench-hidden-"));
  mkdirSync(join(broken, "hidden/t1-hard"), { recursive: true });
  writeFileSync(join(broken, "hidden/t1-hard/grader.mjs"), 'export function grade() { throw new Error("suite crashed"); }\n');
  const res2 = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs2 = mkdtempSync(join(tmpdir(), "bench-logs-"));
  // Its own temp folder: other test files run at the same time and make project-* folders in the shared one.
  const ownTmp = mkdtempSync(join(tmpdir(), "bench-tmp-"));
  const crash = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--checkpoints", "t1-hard", "--hidden", broken, "--results", res2, "--logs", logs2], { env: { ...env, TMPDIR: ownTmp } });
  assert.equal(crash.code, 1);
  assert.match(crash.stderr, /grader failed: suite crashed/);
  const kept = run("find", [logs2, "-type", "f"]).stdout.trim().split("\n").map((f) => f.split("/").pop()).sort();
  assert.deepEqual(kept, ["prompt.md", "stderr.txt", "stdout.jsonl"]);
  const crashed = JSON.parse(readFileSync(run("find", [res2, "-name", "*.json"]).stdout.trim(), "utf8"));
  assert.deepEqual([crashed.score.pass, crashed.score.graderError, crashed.usage.total > 0], [false, "suite crashed", true]);
  assert.deepEqual(readdirSync(ownTmp).filter((n) => n.startsWith("project-")), [], "workspace removed");
  rmSync(ownTmp, { recursive: true, force: true });
  const out2 = join(res2, "RESULTS.md");
  assert.equal(run("node", [join(BENCH, "report.mjs"), "--results", res2, "--out", out2]).code, 0);
  assert.match(readFileSync(out2, "utf8"), /\| t1-hard \| 0\/1 \(0\.00-0\.79\) \| grader errors 1; timeouts 0\/1 \|.*\| no correct delivery \|.*\| 1 \| \[[^\]]+\]\([^)]+\) \|$/m);
  for (const d of [broken, res2, logs2]) rmSync(d, { recursive: true, force: true });

  const missing = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--checkpoints", "t1-hard", "--hidden", logs, "--results", results, "--logs", logs], { env });
  assert.notEqual(missing.code, 0);
  assert.match(missing.stderr, /t1-hard: no grader at/);
  rmSync(results, { recursive: true, force: true });
  rmSync(logs, { recursive: true, force: true });
});

test("token audit: a Claude Code transcript gives each figure of the bundle", () => {
  const a = auditFiles([join(BENCH, "test/fixtures/claude-transcript.jsonl")]);
  // Weighted = input + 1.25 cache write + 0.1 cache read + 5 output; the two lines of msg_a1 count once.
  assert.equal(a.calls, 13);
  assert.equal(a.weighted, 8470);
  assert.deepEqual(a.byCategory, {
    skillLoads: { toolCalls: 1, weighted: 1360 },
    docReads: { toolCalls: 1, weighted: 280 },
    candidateScan: { toolCalls: 1, weighted: 227.5 },
    ciWait: { toolCalls: 1, weighted: 257.5 },
    tests: { toolCalls: 2, weighted: 485 },
    review: { toolCalls: 2, weighted: 2937.5 },
    logRows: { toolCalls: 1, weighted: 1930 },
    other: { toolCalls: 2, weighted: 992.5 },
  });
  assert.deepEqual(Object.keys(a.byRole), ["writer", "reviewer"]);
  assert.deepEqual([a.byRole.writer.calls, a.byRole.writer.weighted, a.byRole.reviewer.calls, a.byRole.reviewer.weighted], [11, 5835, 2, 2635]);
  // The last call: 300 chars of thinking, 100 of text, 40 output tokens.
  assert.deepEqual(a.output, { thinking: 30, text: 220 });
  // Skill, Read, gh issue list, then the first Edit.
  assert.equal(a.toolCallsBeforeFirstEdit, 3);
  // npm test fails, Edit, npm test fails again at 10:00:36; every call after it counts.
  assert.equal(a.tokensAfterFirstFailedFix, 302.5 + 2250 + 385 + 257.5 + 1930 + 367.5);
  // gh pr checks --watch at 10:01:00, next call at 10:06:05.
  assert.deepEqual(a.cacheAfterWait, [{ role: "writer", gapSec: 305, cacheWrite: 1500, cacheRead: 0 }]);
});

/** A zip with stored and deflated entries, enough for the scrubber's reader. */
function zip(entries) {
  const local = [];
  const central = [];
  let offset = 0;
  for (const [i, [name, text]] of entries.entries()) {
    const data = Buffer.isBuffer(text) ? text : Buffer.from(text);
    const method = i % 2 ? 0 : 8;
    const body = method ? deflateRawSync(data) : data;
    const n = Buffer.from(name);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(method, 8);
    head.writeUInt32LE(crc32(data), 14); head.writeUInt32LE(body.length, 18); head.writeUInt32LE(data.length, 22); head.writeUInt16LE(n.length, 26);
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(method, 10);
    cd.writeUInt32LE(crc32(data), 16); cd.writeUInt32LE(body.length, 20); cd.writeUInt32LE(data.length, 24); cd.writeUInt16LE(n.length, 28); cd.writeUInt32LE(offset, 42);
    local.push(head, n, body);
    central.push(cd, n);
    offset += 30 + n.length + body.length;
  }
  const size = central.reduce((t, b) => t + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}

test("scrub.mjs: a raw log holding a token is refused, plain, escaped after scrubbing, or inside a zip", () => {
  const dir = mkdtempSync(join(tmpdir(), "bench-scrub-"));
  // Built at run time so no token-shaped string is committed.
  const token = ["sk", "ant", "api03", "FIXTURE".repeat(4)].join("-");
  const line = (t) => `${JSON.stringify({ type: "message_end", text: `key ${t} used` })}\n`;
  const cli = (...args) => run("node", [join(BENCH, "scrub.mjs"), ...args]);
  writeFileSync(join(dir, "clean.jsonl"), line("none"));
  writeFileSync(join(dir, "stdout.jsonl"), line(token));
  assert.equal(cli(join(dir, "clean.jsonl")).code, 0);
  const plain = cli(join(dir, "stdout.jsonl"));
  assert.equal(plain.code, 1);
  assert.match(plain.stderr, /stdout\.jsonl: anthropic/);
  assert.ok(!plain.stderr.includes(token), "the token is never printed");
  // Scrubbing removes the plain token.
  const ok = cli("--out", join(dir, "out"), join(dir, "stdout.jsonl"));
  assert.equal(ok.code, 0, ok.stderr);
  assert.match(readFileSync(join(dir, "out/stdout.jsonl"), "utf8"), /\[scrubbed:anthropic\]/);
  // The same token with a JSON escape survives scrubbing and is refused after it.
  writeFileSync(join(dir, "escaped.jsonl"), line(token).replace("sk-", "sk\\u002d"));
  assert.deepEqual(scrub.findTokens(scrub.scrub(readFileSync(join(dir, "escaped.jsonl"), "utf8"))), ["anthropic", "openai"]);
  assert.equal(cli("--out", join(dir, "out2"), join(dir, "escaped.jsonl")).code, 1);
  // Inside a zip, and inside a zip in a zip.
  writeFileSync(join(dir, "logs.zip"), zip([["notes.txt", "nothing here"], ["run/stdout.jsonl", line(token)]]));
  writeFileSync(join(dir, "outer.zip"), zip([["inner.zip", readFileSync(join(dir, "logs.zip"))]]));
  for (const z of ["logs.zip", "outer.zip"]) {
    assert.ok(scrub.zipEntries(readFileSync(join(dir, z))).some((e) => e.name.endsWith("run/stdout.jsonl")), z);
    const r = cli("--out", join(dir, "out3"), join(dir, z));
    assert.equal(r.code, 1, z);
    assert.match(r.stderr, /run\/stdout\.jsonl: anthropic/);
    assert.ok(!existsSync(join(dir, "out3", z)), `${z} is not copied`);
  }
  writeFileSync(join(dir, "clean.zip"), zip([["a.txt", "x"], ["b.txt", "y"]]));
  assert.equal(cli(join(dir, "clean.zip")).code, 0);
  rmSync(dir, { recursive: true, force: true });
});

test("run.mjs: a schema 3 result keeps its evidence, and its replay command gives the same checkpoint, arm and bench", () => {
  const env = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}` };
  const dirs = [0, 1, 2, 3].map(() => mkdtempSync(join(tmpdir(), "bench-replay-")));
  const [results, logs, results2, logs2] = dirs;
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--checkpoints", "t1-hard", "--hidden", HIDDEN, "--results", results, "--logs", logs], { env });
  assert.equal(r.code, 0, r.stderr + r.stdout);
  const file = run("find", [results, "-name", "*.json"]).stdout.trim();
  const j = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(j.schema, 3);
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const diff = readFileSync(join(dirname(file), j.evidence.diff.file), "utf8");
  assert.match(diff, /^\+partial$/m, "the committed STATUS.md of the fake runtime");
  assert.equal(j.evidence.diff.sha256, sha(diff));
  assert.deepEqual(JSON.parse(readFileSync(join(dirname(file), j.evidence.graderOutput), "utf8")), j.score);
  assert.equal(j.evidence.rawLogs.asset, `bench-logs-${j.bench}.zip`);
  const logDir = join(logs, j.evidence.rawLogs.path);
  assert.deepEqual(Object.keys(j.evidence.rawLogs.sha256).sort(), readdirSync(logDir).sort(), "every log file is hashed");
  for (const f of readdirSync(logDir)) assert.equal(j.evidence.rawLogs.sha256[f], sha(readFileSync(join(logDir, f))), f);
  // scrub.mjs --out writes, for each file, the bytes whose hash the result names.
  assert.equal(run("node", [join(BENCH, "scrub.mjs"), "--out", join(logs2, "scrubbed"), logDir]).code, 0);
  for (const f of readdirSync(logDir)) assert.equal(j.evidence.rawLogs.scrubbedSha256[f], sha(readFileSync(join(logs2, "scrubbed", f))), f);
  // Pi leaves no transcript the audit reads: the split is null, not a guess.
  assert.deepEqual([j.tokensByRole, j.tokensByCategory, j.transcript], [null, null, null]);
  const [cmd, ...args] = j.evidence.replay.command;
  assert.deepEqual(args.slice(0, 2), ["bench/run.mjs", "--runtime"]);
  const again = run(cmd, [...args, "--results", results2, "--logs", logs2], { env, cwd: REPO });
  assert.equal(again.code, 0, again.stderr + again.stdout);
  const k = JSON.parse(readFileSync(run("find", [results2, "-name", "*.json"]).stdout.trim(), "utf8"));
  assert.deepEqual([k.checkpoint, k.arm, k.bench], [j.checkpoint, j.arm, j.bench]);
  // report.mjs reads schema 1, 2 and 3 side by side, and refuses another.
  writeFileSync(join(results2, "old.json"), JSON.stringify({ ...j, schema: 1, evidence: undefined, tokensByCategory: undefined, transcript: undefined }));
  const rep = run("node", [join(BENCH, "report.mjs"), "--results", results2, "--out", join(results2, "R.md")]);
  assert.equal(rep.code, 0, rep.stderr);
  // Both files are read, in one row of two trials; the row's layout is report.mjs's own (#102 changes it).
  assert.match(readFileSync(join(results2, "R.md"), "utf8"), /\| t1-hard \| 0\/2 \(/);
  writeFileSync(join(results2, "new.json"), JSON.stringify({ ...j, schema: 4 }));
  assert.notEqual(run("node", [join(BENCH, "report.mjs"), "--results", results2, "--out", join(results2, "R.md")]).code, 0);
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

test("run.mjs: the committed diff leaves out .env and scrubs a token in a changed file", () => {
  const results = mkdtempSync(join(tmpdir(), "bench-diff-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-diff-logs-"));
  // Built at run time so no token-shaped string is committed.
  const token = ["sk", "ant", "api03", "FIXTURE".repeat(4)].join("-");
  const env = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}`, FAKE_PI_TOKEN: token };
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--checkpoints", "t1-hard", "--hidden", HIDDEN, "--results", results, "--logs", logs], { env });
  assert.equal(r.code, 0, r.stderr + r.stdout);
  const file = run("find", [results, "-name", "*.json"]).stdout.trim();
  const j = JSON.parse(readFileSync(file, "utf8"));
  const diff = readFileSync(join(dirname(file), j.evidence.diff.file), "utf8");
  assert.ok(!diff.includes(token), "no token in the diff");
  // The fake runtime leaves these untracked after its commit.
  for (const f of [".env", ".envrc", "sub/.env.local", ".runs/log.tsv", "sub/.runs/log.tsv", "node_modules/x/index.js", "sub/node_modules/x/index.js"]) {
    assert.ok(!diff.includes(`b/${f}`), `${f} is left out`);
  }
  assert.match(diff, /b\/NOTES\.md[\s\S]*\[scrubbed:anthropic\]/);
  assert.match(diff, /b\/STATUS\.md/);
  assert.deepEqual([j.evidence.diff.scrubbed, j.evidence.diff.refused], [true, null]);
  assert.equal(run("node", [join(BENCH, "scrub.mjs"), join(dirname(file), j.evidence.diff.file)]).code, 0);
  rmSync(results, { recursive: true, force: true });
  rmSync(logs, { recursive: true, force: true });
});
