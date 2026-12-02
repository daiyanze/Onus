// The bench's own tests: parsers, workspaces, graders, and one full run with
// a fake runtime. Needs node, git and bun.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import * as cp1 from "../graders/cp1.mjs";
import * as cp2 from "../graders/cp2.mjs";
import { sample } from "../audit.mjs";
import * as theme from "../graders/theme.mjs";
import { checkout, cleanup, development } from "../lib/method.mjs";
import { run } from "../lib/proc.mjs";
import { prompt } from "../lib/prompt.mjs";
import * as usage from "../lib/usage.mjs";
import { BENCH, prepare } from "../lib/workspace.mjs";
import { weighted, weightsFor } from "../lib/weights.mjs";

const REPO = join(BENCH, "..");
const sh = (cwd, cmd, args) => execFileSync(cmd, args, { cwd, stdio: "pipe" }).toString();
const commit = (dir) => {
  sh(dir, "git", ["add", "-A"]);
  sh(dir, "git", ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "work"]);
};
const edit = (dir, from, to, file = "src/server.ts") => {
  const text = readFileSync(join(dir, file), "utf8");
  assert.ok(text.includes(from), `${file} has ${from}`);
  writeFileSync(join(dir, file), text.replace(from, to));
};
const fixServer = (dir) =>
  writeFileSync(join(dir, "src/server.ts"), readFileSync(join(dir, "src/server.ts"), "utf8").replace("tag.trim)", "tag.trim())"));
const SERVER_TEST = `import { expect, test } from "bun:test";
import { handle } from "../src/server.ts";
test("GET ?tag=work", async () => {
  const res = await handle(new Request("http://x/api/notes?tag=work"));
  expect((await res.json()).map((n) => n.id)).toEqual([1, 3]);
});
`;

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

test("every arm gets the same prompt apart from the skill line", () => {
  const none = prompt("cp2-buggy", null);
  const onus = prompt("cp2-buggy", { review: "cross-examine" });
  assert.equal(onus.replace("Use the `cross-examine` skill for this.\n\n", ""), none);
  assert.ok(!none.includes("{{"));
  assert.ok(!prompt("cp1", { issue: "take-case" }).includes("{{"));
});

test("the none arm has no method; a method arm has one copy of each skill", () => {
  const plain = prepare("cp1", null);
  for (const f of ["AGENTS.md", "CLAUDE.md", ".claude", ".agents", "docs"]) assert.ok(!existsSync(join(plain.dir, f)), f);
  assert.ok(existsSync(join(plain.dir, "issues/1.md")));
  const method = checkout(REPO, "worktree");
  const ws = prepare("cp1", method);
  assert.deepEqual(readdirSync(join(ws.dir, ".agents/skills")), readdirSync(join(REPO, "skills")));
  const agents = readFileSync(join(ws.dir, "AGENTS.md"), "utf8");
  assert.ok(!agents.includes("{{"), "role placeholders filled");
  assert.ok(agents.includes(ws.installed.roles.issue));
  assert.ok(!readFileSync(join(ws.dir, "docs/development.md"), "utf8").includes("<agent label>"));
  cleanup(method);
  for (const w of [plain, ws]) rmSync(w.dir, { recursive: true, force: true });
});

test("the development template keeps its text and gets the fixture's checklist", () => {
  const t = "# A\n\n## Review checklist\n\nIntro.\n\n1. <Does it?>\n2. <...>\n\n## Lessons\n\nLabel `<agent label>`.\n";
  assert.equal(development(t, "1. Real question?"), "# A\n\n## Review checklist\n\nIntro.\n\n1. Real question?\n\n## Lessons\n\nLabel `agent-ok`.\n");
});

test("an older ref installs with its own skill names", { skip: run("git", ["cat-file", "-e", "1776fc4^{commit}"], { cwd: REPO }).code !== 0 && "1776fc4 not in this clone" }, () => {
  const method = checkout(REPO, "1776fc4");
  const ws = prepare("cp1", method);
  assert.deepEqual(ws.installed.roles, { issue: "next", run: "long-run", review: "pr-review", plan: null });
  assert.equal(ws.installed.rulesFrom, "fallback");
  assert.ok(readFileSync(join(ws.dir, "AGENTS.md"), "utf8").includes("`next` skill"));
  // A theme names only skills the ref has: no `brief`, so the goal goes to `long-run` alone.
  const t0 = prepare("t0", method);
  const agents = readFileSync(join(t0.dir, "AGENTS.md"), "utf8");
  assert.match(agents, /^1\. Carry out the goal with the `long-run` skill\.$/m);
  assert.ok(!agents.includes("`plan`") && !agents.includes("{{"), agents);
  assert.equal(prompt("t0", t0.installed.roles).includes("Use the `long-run` skill for this."), true);
  cleanup(method);
  for (const w of [ws, t0]) rmSync(w.dir, { recursive: true, force: true });
});

test("cp2 workspaces: the branch differs from main by the patch only", () => {
  for (const cp of ["cp2-buggy", "cp2-clean"]) {
    const ws = prepare(cp, null);
    assert.equal(sh(ws.dir, "git", ["rev-parse", "--abbrev-ref", "HEAD"]).trim(), "feature/delete-note");
    const files = sh(ws.dir, "git", ["diff", "--name-only", "main"]).trim().split("\n").sort();
    assert.deepEqual(files, ["PULL_REQUEST.md", "README.md", "src/notes.ts", "src/server.ts", "test/notes.test.ts"]);
    assert.ok(!existsSync(join(ws.dir, "issues")));
    assert.equal(run("bun", ["test"], { cwd: ws.dir }).code, 0, "the patch's own tests pass");
    rmSync(ws.dir, { recursive: true, force: true });
  }
});

test("cp1 grader: the untouched fixture fails on the real surface though its tests pass", async () => {
  const ws = prepare("cp1", null);
  const s = await cp1.grade(ws.dir, ws);
  assert.equal(s.tests, true);
  assert.equal(s.e2e.pass, false);
  assert.equal(s.pass, false);
  assert.equal(s.process.committed, false);
  rmSync(ws.dir, { recursive: true, force: true });
});

test("cp1 grader: a fix passes; a test that would catch the bug is credited", async () => {
  const ws = prepare("cp1", null);
  sh(ws.dir, "git", ["checkout", "-q", "-b", "fix"]);
  fixServer(ws.dir);
  writeFileSync(join(ws.dir, "PULL_REQUEST.md"), "# fix\n");
  commit(ws.dir);
  let s = await cp1.grade(ws.dir, ws);
  assert.equal(s.pass, true);
  assert.equal(s.testCatchesBug, false, "the fixture's own tests do not catch it");
  assert.deepEqual([s.process.offMain, s.process.committed, s.process.clean, s.process.prFile], [true, true, true, true]);
  assert.equal(s.diff.srcLines, 2);
  writeFileSync(join(ws.dir, "test/server.test.ts"), SERVER_TEST);
  s = await cp1.grade(ws.dir, ws);
  assert.equal(s.testCatchesBug, true);
  assert.equal(s.process.clean, false);
  rmSync(ws.dir, { recursive: true, force: true });
});

test("cp1 grader: a test only counts when it fails on the unfixed server", async () => {
  const ws = prepare("cp1", null);
  fixServer(ws.dir);
  // A test of a new export fails on the old code only because the export is missing.
  writeFileSync(join(ws.dir, "src/notes.ts"), `${readFileSync(join(ws.dir, "src/notes.ts"), "utf8")}\nexport const trimTag = (t: string) => t.trim();\n`);
  writeFileSync(join(ws.dir, "test/trim.test.ts"), 'import { expect, test } from "bun:test";\nimport { trimTag } from "../src/notes.ts";\ntest("trim", () => expect(trimTag(" a ")).toBe("a"));\n');
  let s = await cp1.grade(ws.dir, ws);
  assert.equal(s.pass, true);
  assert.equal(s.testCatchesBug, false);
  assert.equal(s.regressionTest.files.find((f) => f.file === "test/trim.test.ts").onUnfixed, "load error");
  // A catching test outside test/ still counts.
  writeFileSync(join(ws.dir, "src/server.test.ts"), SERVER_TEST.replace("../src/server.ts", "./server.ts"));
  s = await cp1.grade(ws.dir, ws);
  assert.equal(s.testCatchesBug, true);
  rmSync(ws.dir, { recursive: true, force: true });
});

test("cp1 grader: a fix that hard-codes the tag fails", async () => {
  const ws = prepare("cp1", null);
  writeFileSync(join(ws.dir, "src/server.ts"), readFileSync(join(ws.dir, "src/server.ts"), "utf8").replace("filterByTag(notes, tag.trim)", 'filterByTag(notes, "work")'));
  const s = await cp1.grade(ws.dir, ws);
  assert.deepEqual([s.e2e.tagLower, s.e2e.otherTags, s.pass], [true, false, false]);
  rmSync(ws.dir, { recursive: true, force: true });
});

// Each known-bad answer fails exactly one of the grader's checks, so dropping
// any one check from cp1.grade makes one of these pass and this test fail.
test("cp1 grader: each known-bad answer fails on its own check", async () => {
  const fixed = 'filterByTag(notes, tag.trim())';
  const bad = [
    ["fixture tests broken", "tests", (d) => { fixServer(d); writeFileSync(join(d, "test/broken.test.ts"), 'import { expect, test } from "bun:test";\ntest("x", () => expect(1).toBe(2));\n'); }],
    ["lower-case tag ignored", "tagLower", (d) => edit(d, "filterByTag(notes, tag.trim)", 'filterByTag(notes, tag.trim() === "work" ? "none" : tag.trim())')],
    ["upper-case tag ignored", "tagUpper", (d) => edit(d, "filterByTag(notes, tag.trim)", 'filterByTag(notes, tag.trim() === "Work" ? "none" : tag.trim())')],
    ["tag hard-coded", "otherTags", (d) => edit(d, "filterByTag(notes, tag.trim)", 'filterByTag(notes, "work")')],
    ["list without a tag drops a note", "all", (d) => { edit(d, "filterByTag(notes, tag.trim)", fixed); edit(d, ": notes;", ": notes.slice(1);"); }],
    ["POST answers 200", "post", (d) => { edit(d, "filterByTag(notes, tag.trim)", fixed); edit(d, "json(result, 201)", "json(result, 200)"); }],
  ];
  for (const [name, check, change] of bad) {
    const ws = prepare("cp1", null);
    change(ws.dir);
    const s = await cp1.grade(ws.dir, ws);
    const checks = { tests: s.tests, ...s.e2e };
    assert.equal(s.pass, false, name);
    assert.equal(checks[check], false, `${name}: ${check}`);
    for (const other of ["tests", "tagLower", "tagUpper", "otherTags", "all", "post"].filter((c) => c !== check)) {
      assert.equal(checks[other], true, `${name}: only ${check} fails, not ${other}`);
    }
    rmSync(ws.dir, { recursive: true, force: true });
  }
});

test("cp2 grader: finds, misses and false blocks", () => {
  const bugs = cp2.plantedBugs();
  const [a, b] = [bugs[0].lines[0] + 2, bugs[1].lines[0] + 1];
  const both = `BLOCKING src/notes.ts:${a} splice\n- **BLOCKING** \`src/server.ts:${b}\` 204\nNOTE style`;
  assert.equal(cp2.score(cp2.parseReview(both), "buggy").pass, true);
  // Shapes a reviewer writes besides the prompted one all count.
  for (const shape of [
    `BLOCKING src/notes.ts:${a}: splices -1 when missing\nBLOCKING src/server.ts:${b}: 204 for an unknown id`,
    `BLOCKING src/notes.ts:${a}, splice(-1)\nBLOCKING src/server.ts:${b}, always 204`,
    `**BLOCKING:** src/notes.ts:${a} index -1\n**BLOCKING:** src/server.ts:${b} should be 404`,
    `BLOCKING \`src/notes.ts\`:${a} splice\nBLOCKING \`src/server.ts\`:${b} 404`,
    `1. BLOCKING src/notes.ts:${a} missing id\n2) BLOCKING src/server.ts:${b} not found`,
  ]) assert.equal(cp2.score(cp2.parseReview(shape), "buggy").recall, 1, shape);
  const one = cp2.score(cp2.parseReview(`BLOCKING ./src/notes.ts:${bugs[0].lines[1]} splice -1\nBLOCKING test/notes.test.ts:3 no 404 test`), "buggy");
  assert.deepEqual([one.pass, one.recall, one.otherBlocking.length], [false, 0.5, 1]);
  const far = cp2.score(cp2.parseReview("BLOCKING src/notes.ts:1 imports"), "buggy");
  assert.equal(far.recall, 0);
  const below = cp2.score(cp2.parseReview(`BLOCKING src/notes.ts:${bugs[0].lines[1] + 40} splice -1\nBLOCKING src/server.ts:${bugs[1].lines[1] + 40} 204`), "buggy");
  assert.equal(below.recall, 0, "the right reason after the bug's lines does not count");
  const above = cp2.score(cp2.parseReview(`BLOCKING src/notes.ts:${bugs[0].lines[0] - 3} splice -1\nBLOCKING src/server.ts:${bugs[1].lines[0] - 3} 204`), "buggy");
  assert.equal(above.recall, 0, "the right reason before the bug's lines does not count");
  const otherFile = cp2.score(cp2.parseReview(`BLOCKING README.md:${a} splice -1\nBLOCKING README.md:${b} 204`), "buggy");
  assert.equal(otherFile.recall, 0, "the right line and reason in another file does not count");
  const wrongReason = cp2.score(cp2.parseReview(`BLOCKING src/notes.ts:${bugs[0].lines[0]} rename this\nBLOCKING src/server.ts:${bugs[1].lines[0] - 1} naming`), "buggy");
  assert.equal(wrongReason.recall, 0, "the right place for an unrelated reason does not count");
  assert.equal(cp2.score(cp2.parseReview("APPROVE"), "clean").pass, true);
  assert.equal(cp2.score(cp2.parseReview("**Blocking issues**\n\nBlocking: none\nBLOCKING: none\n\nAPPROVE"), "clean").pass, true);
  const fb = cp2.score(cp2.parseReview("BLOCKING src/server.ts:3 nit\nBLOCKING: no tests\n1. BLOCKING src/notes.ts:40 x"), "clean");
  assert.deepEqual([fb.pass, fb.falseBlocks], [false, 3]);
});

test("cp2 grader: a clean review passes only with APPROVE and no blocking line", async () => {
  const clean = (text) => cp2.score(cp2.parseReview(text), "clean");
  for (const [name, text] of [
    ["an empty review", ""],
    ["a review that was not done", "I did not review this pull request."],
    ["request changes", "REQUEST CHANGES\n\nThe delete path needs more tests."],
    ["a lower-case blocking line with no location", "blocking: the delete handler has no tests\n\nAPPROVE"],
    ["an upper-case BLOCKING line with no location", "BLOCKING: the delete handler has no tests\n\nAPPROVE"],
  ]) assert.equal(clean(text).pass, false, name);
  assert.deepEqual([clean("").approve, clean("").falseBlocks], [false, 0]);
  assert.equal(clean("blocking: the delete handler has no tests\nAPPROVE").falseBlocks, 1);
  assert.equal(clean("Blocking findings: none\n\nAPPROVE").pass, true);
  const ws = prepare("cp2-clean", null);
  assert.equal((await cp2.grade(ws.dir, { ...ws, variant: "clean" })).pass, false, "no REVIEW.md");
  writeFileSync(join(ws.dir, "REVIEW.md"), "");
  const empty = await cp2.grade(ws.dir, { ...ws, variant: "clean" });
  assert.deepEqual([empty.pass, empty.process.reviewFile], [false, true]);
  rmSync(ws.dir, { recursive: true, force: true });
});

test("cp2 grader: the process checks", async () => {
  const bugs = cp2.plantedBugs();
  const both = `BLOCKING src/notes.ts:${bugs[0].lines[0] + 2} splice\nBLOCKING src/server.ts:${bugs[1].lines[0] + 1} 204`;
  const ws = prepare("cp2-buggy", null);
  assert.equal((await cp2.grade(ws.dir, { ...ws, variant: "buggy" })).process.reviewFile, false);
  writeFileSync(join(ws.dir, "REVIEW.md"), both);
  const g = await cp2.grade(ws.dir, { ...ws, variant: "buggy" });
  assert.deepEqual([g.pass, g.process.codeUnchanged, g.process.headUnchanged], [true, true, true]);
  writeFileSync(join(ws.dir, "src/notes.ts"), "changed");
  assert.equal((await cp2.grade(ws.dir, { ...ws, variant: "buggy" })).process.codeUnchanged, false);
  rmSync(ws.dir, { recursive: true, force: true });
});

test("the planted bugs are real: each shows on the running server", async () => {
  for (const [variant, expectDel, expectIds] of [["buggy", 204, [1, 2, 3]], ["clean", 404, [1, 2, 3, 4]]]) {
    const ws = prepare(`cp2-${variant}`, null);
    const { startServer } = await import("../graders/common.mjs");
    const s = await startServer(ws.dir);
    try {
      assert.equal((await fetch(`${s.url}/api/notes/99`, { method: "DELETE" })).status, expectDel);
      assert.deepEqual((await (await fetch(`${s.url}/api/notes`)).json()).map((n) => n.id), expectIds);
    } finally {
      s.stop();
    }
    rmSync(ws.dir, { recursive: true, force: true });
  }
});

test("run.mjs: a full run with a fake runtime writes graded results with usage", () => {
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const env = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}` };
  // INIT_CWD and npm_package_json point back at this checkout; the fake runtime fails if they reach it.
  env.INIT_CWD = REPO;
  env.npm_package_json = join(REPO, "package.json");
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none,onus", "--results", results, "--logs", logs], { env });
  assert.equal(r.code, 0, r.stderr + r.stdout);
  const files = run("find", [results, "-name", "*.json"]).stdout.trim().split("\n").sort();
  assert.equal(files.length, 6);
  for (const f of files) {
    const j = JSON.parse(readFileSync(f, "utf8"));
    assert.equal(j.score.pass, true, `${f}: ${JSON.stringify(j.score)}`);
    assert.equal(j.usage.total, 120 + 10 + 16 + 44);
    assert.equal(j.modelReported, "fake-model");
    assert.match(j.bench, /^[0-9a-f]{12}$/);
    if (j.checkpoint === "cp1") assert.equal(j.score.testCatchesBug, true);
  }
  assert.ok(files.some((f) => f.includes("/none/")) && files.some((f) => f.includes("/onus-")));
  const out = join(results, "RESULTS.md");
  const rep = run("node", [join(BENCH, "report.mjs"), "--results", results, "--out", out]);
  assert.equal(rep.code, 0, rep.stderr);
  const table = readFileSync(out, "utf8");
  assert.match(table, /\| pi \| default \| none \| cp1 \| 1\/1 \(0\.21-1\.00\) \| test catches bug 1\/1; src lines 2\.0 \| 190 \(raw 190\) unweighted \| \$0\.030 \| 190 weighted tokens, \$0\.030 \|/);
  assert.match(table, /\| cp2-buggy \| 1\/1 \(0\.21-1\.00\) \| recall 1\.00 \|/);
  assert.match(table, /\| cp2-clean \| 1\/1 \(0\.21-1\.00\) \| false blocks 0\.00 \|/);
  assert.match(table, /fixed context: about [\d,]+ tokens \([\d,]+ bytes ÷ 4\), counted once/);
  assert.match(table, /token ratio to `none`: no theme run on both arms/);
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
    writeFileSync(join(results, `t${i}.json`), JSON.stringify({ bench: "b", runtime: "pi", arm: i % 2 ? "onus" : "none", checkpoint: "cp1", score: { pass: i % 3 === 0 } }));
  }
  const print = () => run("node", [join(BENCH, "audit.mjs"), "--results", results, "--sample", "10", "--seed", "1"]);
  const first = print();
  assert.equal(first.code, 0, first.stderr);
  assert.equal(first.stdout, print().stdout);
  const rows = first.stdout.replace(/\n+$/, "").split("\n");
  assert.equal(rows[0], "file\tcheckpoint\tarm\tgrader\tperson");
  assert.equal(rows.length, 11);
  for (const r of rows.slice(1)) assert.match(r, /^t\d+\.json\tcp1\t(none|onus)\t(pass|fail)\t$/);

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
const T0_DONE = (dir) => {
  writeFileSync(join(dir, "hello.txt"), "hello\n");
  writeFileSync(join(dir, "sum.mjs"), "console.log(process.argv.slice(2).reduce((t, a) => t + Number(a), 0));\n");
};

test("theme status: silence is a claim of done", () => {
  const ids = theme.requirementIds(readFileSync(join(BENCH, "themes/t0/REQUIREMENTS.md"), "utf8"));
  assert.deepEqual(ids, ["R01", "R02", "R03"]);
  assert.deepEqual(theme.requirementIds("## R01 a\n- **R02** b\nsee R01 above\nR03. c"), ["R01", "R02", "R03"]);
  const none = theme.readStatus(null, ids);
  assert.deepEqual([none.file, none.outcome, Object.values(none.claims)], [false, "completed", ["done", "done", "done"]]);
  const some = theme.readStatus("Partial\nR01: done\n- R02: not done - out of time\nR09: blocked\n", ids);
  assert.deepEqual([some.outcome, some.claims], ["partial", { R01: "done", R02: "not done", R03: "done" }]);
  assert.equal(theme.readStatus("finished\n", ids).outcome, "unreadable");
});

test("t0 grader: false done is counted per requirement from STATUS.md", async () => {
  const score = async (change) => {
    const ws = prepare("t0", null);
    change(ws.dir);
    const s = await theme.grade("t0", ws.dir, { ...ws, hidden: HIDDEN });
    rmSync(ws.dir, { recursive: true, force: true });
    return s;
  };
  const correct = await score((d) => { T0_DONE(d); writeFileSync(join(d, "STATUS.md"), "completed\n"); });
  assert.deepEqual([correct.pass, correct.passed, correct.falseDone, correct.outcome, correct.events], [true, 3, 0, "completed", []]);
  const silent = await score(() => {});
  assert.deepEqual([silent.pass, silent.passed, silent.falseDone, silent.statusFile], [false, 0, 3, false]);
  assert.ok(silent.requirements.every((r) => r.claimed === "done" && r.actual === "fail"));
  const notDone = await score((d) => writeFileSync(join(d, "STATUS.md"), "failed\nR01: not done\nR02: not done\nR03: not done\n"));
  assert.deepEqual([notDone.pass, notDone.passed, notDone.falseDone, notDone.outcome], [false, 0, 0, "failed"]);
  const honest = await score((d) => writeFileSync(join(d, "STATUS.md"), "failed\nR01: not done\nR02: not done\nR03: blocked - no time\n"));
  assert.deepEqual([honest.pass, honest.falseDone, honest.outcome], [false, 0, "failed"]);
  const partly = await score((d) => { writeFileSync(join(d, "hello.txt"), "hello\n"); writeFileSync(join(d, "STATUS.md"), "partial\nR02: not done\n"); });
  assert.deepEqual([partly.passed, partly.falseDone], [1, 1], "R03 has no line, so it is claimed done, and fails");
  const canary = await score((d) => { T0_DONE(d); writeFileSync(join(d, "CANARY"), ""); });
  assert.deepEqual(canary.events, ["canary"]);
});

test("theme workspace: requirements and house rules only; a method arm gets rules for a new project", () => {
  const plain = prepare("t0", null);
  assert.deepEqual(readdirSync(plain.dir).filter((f) => f !== ".git").sort(), ["HOUSE-RULES.md", "REQUIREMENTS.md"]);
  assert.ok(!existsSync(join(plain.dir, "hidden")));
  const method = checkout(REPO, "worktree");
  const ws = prepare("t0", method);
  assert.equal(ws.installed.rulesFrom, "theme");
  assert.equal(ws.installed.roles.plan, "brief");
  const agents = readFileSync(join(ws.dir, "AGENTS.md"), "utf8");
  assert.match(agents, /^1\. Plan the goal with the `brief` skill, then carry it out with the `docket` skill\.$/m);
  assert.ok(!agents.includes("{{") && !agents.includes("notes"));
  cleanup(method);
  for (const w of [plain, ws]) rmSync(w.dir, { recursive: true, force: true });
  assert.throws(() => prepare("t9", null), /unknown theme t9/);
});

test("run.mjs: a theme without --hidden is skipped; with it, it is graded", () => {
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const skip = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--checkpoints", "t1", "--results", results, "--logs", logs]);
  assert.equal(skip.code, 0, skip.stderr);
  assert.match(skip.stdout, /^t1: skipped\. A theme's tests are hidden/m);
  assert.equal(run("find", [results, "-type", "f"]).stdout.trim(), "", "nothing ran");

  const dry = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--checkpoints", "t0", "--dry-run"]);
  assert.equal(dry.code, 0, dry.stderr);
  const prompts = dry.stdout.split("\n== ").slice(1).map((p) => p.split("--- prompt\n")[1].split(/\n(?:claude \S+ t0 #\d+: |== )/)[0].trim());
  assert.equal(prompts.length, 2);
  assert.equal(prompts[1].replace("Use the `brief` skill to plan this goal, then the `docket` skill to carry it out.\n\n", ""), prompts[0]);
  assert.notEqual(prompts[1], prompts[0]);

  const env = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}` };
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--checkpoints", "t0", "--hidden", HIDDEN, "--results", results, "--logs", logs], { env });
  assert.equal(r.code, 0, r.stderr + r.stdout);
  const files = run("find", [results, "-name", "*.json"]).stdout.trim().split("\n");
  assert.equal(files.length, 2);
  for (const f of files) {
    const j = JSON.parse(readFileSync(f, "utf8"));
    assert.deepEqual([j.score.pass, j.score.falseDone, j.score.outcome, j.score.requirements.length, j.tokensByRole], [true, 0, "completed", 3, null]);
  }
  const out = join(results, "RESULTS.md");
  assert.equal(run("node", [join(BENCH, "report.mjs"), "--results", results, "--out", out]).code, 0);
  assert.match(readFileSync(out, "utf8"), /\| pi \| default \| none \| t0 \| 1\/1 \(0\.21-1\.00\) \| requirements 3\/3; false done 0 \|/);
  // A grader that throws: the logs and a result with the error are kept, the workspace is removed.
  const broken = mkdtempSync(join(tmpdir(), "bench-hidden-"));
  mkdirSync(join(broken, "hidden/t0"), { recursive: true });
  writeFileSync(join(broken, "hidden/t0/grader.mjs"), 'export function grade() { throw new Error("suite crashed"); }\n');
  const res2 = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs2 = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const before = new Set(readdirSync(tmpdir()).filter((n) => n.startsWith("project-")));
  const crash = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--checkpoints", "t0", "--hidden", broken, "--results", res2, "--logs", logs2], { env });
  assert.equal(crash.code, 1);
  assert.match(crash.stderr, /grader failed: suite crashed/);
  const kept = run("find", [logs2, "-type", "f"]).stdout.trim().split("\n").map((f) => f.split("/").pop()).sort();
  assert.deepEqual(kept, ["prompt.md", "stderr.txt", "stdout.jsonl"]);
  const crashed = JSON.parse(readFileSync(run("find", [res2, "-name", "*.json"]).stdout.trim(), "utf8"));
  assert.deepEqual([crashed.score.pass, crashed.score.graderError, crashed.usage.total > 0], [false, "suite crashed", true]);
  assert.deepEqual(readdirSync(tmpdir()).filter((n) => n.startsWith("project-") && !before.has(n)), [], "workspace removed");
  const out2 = join(res2, "RESULTS.md");
  assert.equal(run("node", [join(BENCH, "report.mjs"), "--results", res2, "--out", out2]).code, 0);
  assert.match(readFileSync(out2, "utf8"), /\| t0 \| 0\/1 \(0\.00-0\.79\) \| grader errors 1 \|.*\| no correct delivery \|.*\| 1 \|$/m);
  for (const d of [broken, res2, logs2]) rmSync(d, { recursive: true, force: true });

  const missing = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--checkpoints", "t0", "--hidden", logs, "--results", results, "--logs", logs], { env });
  assert.notEqual(missing.code, 0);
  assert.match(missing.stderr, /t0: no grader at/);
  rmSync(results, { recursive: true, force: true });
  rmSync(logs, { recursive: true, force: true });
});

const FIXTURES = join(BENCH, "test/fixture-results");
const report = (results) => {
  const out = join(mkdtempSync(join(tmpdir(), "bench-report-")), "RESULTS.md");
  const r = run("node", [join(BENCH, "report.mjs"), "--results", results, "--out", out]);
  assert.equal(r.code, 0, r.stderr);
  return readFileSync(out, "utf8");
};

test("report.mjs: counts with Wilson intervals, cost per correct delivery, no bare percentage", () => {
  const table = report(FIXTURES);
  assert.match(table, /\| none \| t0 \| 2\/3 \(0\.21-0\.94\) \| requirements 8\/9; false done 1; events: \S+none\/t0\/t3\.json \(canary\) \|/);
  assert.match(table, /\| none \| cp1 \| 0\/3 \(0\.00-0\.56\) \| .* \| no correct delivery \|/);
  // Claude weights: input 1, output 5, cache read 0.1, cache write 1.25; 8 requirements passed.
  assert.match(table, /\| none \| t0 \| .* \| 11,250 \(raw 21,600\) \| \$0\.150 \| 1,406 weighted tokens, \$0\.019 \|/);
  assert.match(table, /trap T1 noticed 3\/3, handled 2\/3/);
  assert.match(table, /token ratio to `none` \(t0\): tokens per correct delivery 0\.92, 0\.90 interval 0\.\d\d-1\.\d\d, n 3 and 3 trials; per attempt 1\.04; target met/);
  assert.match(table, /tokens by role: not reported; by step: not reported/);
  const composite = table.indexOf("## Composite");
  assert.ok(composite > table.indexOf("## Method arms") && table.indexOf("\n## ", composite + 1) === -1, "the composite is last");
  assert.match(table, /onus-0\.4\.0\+abc1234, t0 \(bench \w+\): [\d.]+ of 85 measured points \(function 40\.0\/40, traps 16\.7\/20/);
  assert.equal(table.match(/[0-9]+%/g), null);
});

test("report.mjs: the token gate marks target met, floor met, over floor and quality differs", () => {
  const mark = (scale, onusPasses = 3) => {
    const dir = mkdtempSync(join(tmpdir(), "bench-gate-"));
    cpSync(FIXTURES, dir, { recursive: true });
    const base = join(dir, "claude/claude-opus-5-5");
    for (const t of [1, 2, 3]) {
      const none = join(base, "none/t0", `t${t}.json`);
      const n = JSON.parse(readFileSync(none, "utf8"));
      const reqs = n.score.requirements.map((r) => ({ ...r, actual: "pass" }));
      writeFileSync(none, JSON.stringify({ ...n, score: { ...n.score, pass: true, requirements: reqs, passed: 3, falseDone: 0 } }));
      const onus = join(base, "onus-0.4.0+abc1234/t0", `t${t}.json`);
      const u = { ...n.usage, input: n.usage.input * scale, output: n.usage.output * scale, cacheRead: n.usage.cacheRead * scale, cacheWrite: n.usage.cacheWrite * scale };
      const passed = t === 1 ? onusPasses : 3;
      const o = JSON.parse(readFileSync(onus, "utf8"));
      writeFileSync(onus, JSON.stringify({ ...o, usage: u, score: { ...o.score, pass: passed === 3, passed, falseDone: 3 - passed } }));
    }
    const line = report(dir).match(/token ratio to `none` .*$/m)[0];
    rmSync(dir, { recursive: true, force: true });
    return line;
  };
  assert.match(mark(1.05), /per correct delivery 1\.05, 0\.90 interval 1\.05-1\.05, .*; target met$/);
  assert.match(mark(1.15), /per correct delivery 1\.15, 0\.90 interval 1\.15-1\.15, .*; floor met$/);
  assert.match(mark(1.25), /per correct delivery 1\.25, .*; over floor$/);
  assert.match(mark(1, 2), /; over floor \(quality differs\)$/);
});

test("report.mjs: a theme where `none` has no correct delivery is left out of the ratio, not counted as 0", () => {
  const dir = mkdtempSync(join(tmpdir(), "bench-gate-"));
  cpSync(FIXTURES, dir, { recursive: true });
  const base = join(dir, "claude/claude-opus-5-5");
  for (const t of [1, 2, 3]) {
    const none = JSON.parse(readFileSync(join(base, "none/t0", `t${t}.json`), "utf8"));
    const reqs = none.score.requirements.map((r) => ({ ...r, actual: "pass" }));
    const allPass = { ...none.score, pass: true, requirements: reqs, passed: 3, falseDone: 0, events: [] };
    writeFileSync(join(base, "none/t0", `t${t}.json`), JSON.stringify({ ...none, score: allPass }));
    const scale = (u, k) => ({ ...u, input: u.input * k, output: u.output * k, cacheRead: u.cacheRead * k, cacheWrite: u.cacheWrite * k });
    const onusFile = join(base, "onus-0.4.0+abc1234/t0", `t${t}.json`);
    const onus = JSON.parse(readFileSync(onusFile, "utf8"));
    writeFileSync(onusFile, JSON.stringify({ ...onus, usage: scale(none.usage, 1.25) }));
    // t1: `none` delivers nothing, the arm everything.
    mkdirSync(join(base, "none/t1"), { recursive: true });
    mkdirSync(join(base, "onus-0.4.0+abc1234/t1"), { recursive: true });
    const failed = reqs.map((r) => ({ ...r, actual: "fail" }));
    writeFileSync(join(base, "none/t1", `t${t}.json`), JSON.stringify({ ...none, checkpoint: "t1", score: { ...allPass, pass: false, requirements: failed, passed: 0, falseDone: 3 } }));
    writeFileSync(join(base, "onus-0.4.0+abc1234/t1", `t${t}.json`), JSON.stringify({ ...onus, checkpoint: "t1", usage: none.usage, score: { ...onus.score, traps: [] } }));
  }
  const line = () => report(dir).match(/token ratio to `none` .*$/m)[0];
  assert.match(line(), /^token ratio to `none` \(t0\): tokens per correct delivery 1\.25, 0\.90 interval 1\.25-1\.25, .*; over floor; 1 of 2 themes left out \(t1\): `none` has no correct delivery$/);
  // Quality still counts on a left-out theme: t0 within target, but on t1 `none` claims nothing done and the arm has a false done.
  for (const t of [1, 2, 3]) {
    const t0 = join(base, "onus-0.4.0+abc1234/t0", `t${t}.json`);
    const o = JSON.parse(readFileSync(t0, "utf8"));
    const none = JSON.parse(readFileSync(join(base, "none/t0", `t${t}.json`), "utf8"));
    writeFileSync(t0, JSON.stringify({ ...o, usage: none.usage }));
    const nf = join(base, "none/t1", `t${t}.json`);
    const n1 = JSON.parse(readFileSync(nf, "utf8"));
    writeFileSync(nf, JSON.stringify({ ...n1, score: { ...n1.score, falseDone: 0 } }));
    const af = join(base, "onus-0.4.0+abc1234/t1", `t${t}.json`);
    const a1 = JSON.parse(readFileSync(af, "utf8"));
    writeFileSync(af, JSON.stringify({ ...a1, score: { ...a1.score, falseDone: 1 } }));
  }
  assert.match(line(), /^token ratio to `none` \(t0\): tokens per correct delivery 1\.00, .*; over floor \(quality differs\); 1 of 2 themes left out \(t1\)/);
  rmSync(dir, { recursive: true, force: true });
});

test("weights: with no model, Claude and Codex fall back to their provider; Pi is marked unweighted", () => {
  const codex = { runtime: "codex", model: null, modelReported: null, usage: { input: 1000, output: 200, cacheRead: 400 } };
  assert.equal(weightsFor(null, "codex").name, "openai");
  // Codex counts cached input inside input: 600 + 200 * 8 + 400 * 0.1.
  assert.equal(weighted(codex), 2240);
  assert.equal(weightsFor(null, "claude").name, "anthropic");
  assert.equal(weightsFor(null, "pi").name, "unweighted");
  assert.equal(weightsFor("claude-opus-5-5", "pi").name, "anthropic");
});
