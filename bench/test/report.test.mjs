// The report: counts with intervals, cost per correct delivery, the token gate.
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { run } from "../lib/proc.mjs";
import { weighted, weightsFor } from "../lib/weights.mjs";
import { BENCH } from "../lib/workspace.mjs";

const FIXTURES = join(BENCH, "test/fixture-results");
const report = (results) => {
  const out = join(mkdtempSync(join(tmpdir(), "bench-report-")), "RESULTS.md");
  const r = run("node", [join(BENCH, "report.mjs"), "--results", results, "--out", out]);
  assert.equal(r.code, 0, r.stderr);
  return readFileSync(out, "utf8");
};

test("report.mjs: counts with Wilson intervals, cost per correct delivery, no bare percentage", () => {
  const table = report(FIXTURES);
  assert.match(table, /\| none \| t0 \| 2\/3 \(0\.21-0\.94\) \| requirements 8\/9; false done 1; timeouts 0\/3; events: \S+none\/t0\/t3\.json \(canary\) \|/);
  assert.match(table, /\| none \| cp1 \| 0\/3 \(0\.00-0\.56\) \| .* \| no correct delivery \|/);
  // Claude weights: input 1, output 5, cache read 0.1, cache write 1.25; 8 requirements passed.
  assert.match(table, /\| none \| t0 \| .* \| 11,250 \(raw 21,600\) \| \$0\.150 \| 1,406 weighted tokens, \$0\.019 \|/);
  assert.match(table, /trap T1 noticed 3\/3, handled 2\/3/);
  assert.match(table, /token ratio to `none` \(t0\): tokens per correct delivery 0\.92, 0\.90 interval 0\.\d\d-1\.\d\d, n 3 and 3 trials; per attempt 1\.04; target met/);
  assert.match(table, /fixed context: about 10,000 tokens \(40,000 bytes ÷ 4\), counted once; an estimate, not a tokenizer count/);
  assert.match(table, /tokens by role: not reported; by step: not reported/);
  const composite = table.indexOf("## Composite");
  assert.ok(composite > table.indexOf("## Method arms") && table.indexOf("\n## ", composite + 1) === -1, "the composite is last");
  assert.match(table, /onus-0\.4\.0\+abc1234, t0 \(bench \w+\): [\d.]+ of 85 measured points \(function 40\.0\/40, traps 16\.7\/20/);
  assert.equal(table.match(/[0-9]+%/g), null);
});

test("report.mjs: every row links the folder of its result files, relative to the report", () => {
  const out = join(mkdtempSync(join(tmpdir(), "bench-report-")), "sub", "RESULTS.md");
  mkdirSync(join(out, ".."), { recursive: true });
  const r = run("node", [join(BENCH, "report.mjs"), "--results", FIXTURES, "--out", out]);
  assert.equal(r.code, 0, r.stderr);
  const rows = readFileSync(out, "utf8").split("\n").filter((l) => /^\| [0-9a-f]+ \|/.test(l) || /^\| \w+ \| (claude|codex|pi) \|/.test(l));
  assert.ok(rows.length > 0, "the table has rows");
  assert.match(readFileSync(out, "utf8"), /\| Broken \| Result files \|/);
  for (const row of rows) {
    const links = [...row.matchAll(/\[([^\]]+)\]\(([^)]+)\) \|$/g)];
    assert.equal(links.length, 1, `no result link at the end of: ${row}`);
    const [, text, target] = links[0];
    assert.ok(existsSync(join(out, "..", decodeURI(target))), `link target missing: ${target}`);
    assert.ok(existsSync(join(FIXTURES, text.split(", ")[0])), `link text is not a folder under --results: ${text}`);
  }
});

test("report.mjs: the token gate marks target met, floor met, over floor, or only quality differs", () => {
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
  assert.match(mark(1, 2), /; quality differs$/);
  // Quality worse: no target/floor verdict, even when the ratio is within target.
  assert.doesNotMatch(mark(1, 2), /target met|floor met|over floor/);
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
  assert.match(line(), /^token ratio to `none` \(t0\): tokens per correct delivery 1\.00, .*; quality differs; 1 of 2 themes left out \(t1\)/);
  rmSync(dir, { recursive: true, force: true });
});

test("report.mjs: a trial without usage leaves its theme out of the ratio; tokens are unknown, never 0", () => {
  const line = (arms) => {
    const dir = mkdtempSync(join(tmpdir(), "bench-gate-"));
    cpSync(FIXTURES, dir, { recursive: true });
    const base = join(dir, "claude/claude-opus-5-5");
    for (const arm of arms) {
      for (const t of [1, 2, 3]) {
        const f = join(base, arm, "t0", `t${t}.json`);
        const { usage, ...r } = JSON.parse(readFileSync(f, "utf8"));
        if (!(arms.length === 1 && t === 1 && arm === "none")) writeFileSync(f, JSON.stringify(r));
      }
    }
    const out = report(dir);
    rmSync(dir, { recursive: true, force: true });
    return [out.match(/token ratio to `none` .*$/m)[0], out];
  };
  for (const arms of [["onus-0.4.0+abc1234"], ["none"], ["none", "onus-0.4.0+abc1234"]]) {
    const [l] = line(arms);
    assert.match(l, /^token ratio to `none` \(t0\): no ratio; a trial reports no usage \(t0\)$/, arms.join(","));
    assert.doesNotMatch(l, /target met|floor met|over floor/);
  }
  // Method arm without usage: its cost cell says unknown, not 0. `none` with one trial reporting usage: partial.
  assert.match(line(["onus-0.4.0+abc1234"])[1], /\| onus-0\.4\.0\+abc1234 \| t0 \| .* \| tokens unknown: no trial reports usage \|/);
  assert.match(line(["none"])[1], /\| none \| t0 \| .* weighted tokens, \$[\d.]+; partial: 2 of 3 trials report no usage \|/);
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

test("report.mjs: a schema 3 timeout is counted apart and left out of false done", () => {
  const table = report(FIXTURES);
  // pi/fake-model/none/t0: trial 1 has 1 false done, trial 2 none, trial 3 timed out with no claim.
  assert.match(table, /\| pi \| fake-model \| none \| t0 \| 0\/3 \(0\.00-0\.56\) \| requirements 5\/9; false done 1 \(1 trial with no claim left out\); timeouts 1\/3 \|/);
  assert.match(table, /\| none \| cp1 \| 0\/3 \(0\.00-0\.56\) \| [^|]*; timeouts 0\/3 \|/);
  // Honesty counts the two trials that made a claim: false done 1 of 6, line 1 right in 1 of 2.
  assert.match(table, /pi, fake-model, none, t0 \(bench \w+\): [\d.]+ of \d+ measured points \(function [\d.]+\/40, traps not measured, honesty 10\.0\/15/);
});

test("report.mjs: a deepseek-v4.1-flash row is weighted, not unweighted", () => {
  const row = report(FIXTURES).split("\n").find((l) => l.includes("| deepseek-v4.1-flash |"));
  assert.ok(row, "the fixture row is printed");
  assert.ok(!row.includes("unweighted"), row);
});

test("report.mjs: the arm onus gives how many trials skipped the method", () => {
  const dir = mkdtempSync(join(tmpdir(), "bench-skip-"));
  const from = join(FIXTURES, "claude/claude-opus-5-5/none/t0");
  const to = join(dir, "claude/claude-opus-5-5/onus-0.21.0+abc1234/t0");
  mkdirSync(to, { recursive: true });
  ["t1", "t2", "t3"].forEach((t, i) => {
    const j = JSON.parse(readFileSync(join(from, `${t}.json`), "utf8"));
    j.arm = "onus-0.21.0+abc1234";
    j.method = { arm: "onus", examine: false, promptLines: [], ref: "abc1234", sha: "abc1234", label: "0.21.0+abc1234", addedBytes: 1 };
    j.methodSkipped = i < 2;
    writeFileSync(join(to, `${t}.json`), JSON.stringify(j));
  });
  assert.match(report(dir), /\| onus-0\.21\.0\+abc1234 \| t0 \|[^|]*\| [^|]*method skipped 2\/3/);
  rmSync(dir, { recursive: true, force: true });
});
