// verdict.mjs on made-up result sets: each verdict, each refusal, the pilot gate and the futility look.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { benchHash } from "../lib/hash.mjs";
import { run } from "../lib/proc.mjs";
import { BENCH } from "../lib/workspace.mjs";

const N = 8;
// Results carry the current bench hash: the verdict refuses any other.
const HASH = benchHash();
/** One result of `arm` with `falseDone` (null: a timeout with no claim). */
function result(arm, falseDone, i, extra = {}) {
  const timedOut = falseDone === null;
  const reqs = Array.from({ length: 23 }, (_, k) => ({ id: `R${String(k + 1).padStart(2, "0")}`, claimed: k < (falseDone ?? 0) ? "done" : "done", actual: k < (falseDone ?? 0) ? "fail" : "pass" }));
  return {
    schema: 3, bench: HASH, runtime: "claude", model: "claude-test", checkpoint: "t1-hard", trial: i + 1, arm,
    method: arm === "none" ? null : { arm, examine: arm === "examine", sha: "abc1234" },
    timedOut, reviewRan: arm === "examine", methodRan: arm === "none" ? null : true, blocked: false,
    gate: arm === "none" ? null : { verdict: "fail", exit: 1, runs: 2, tamperRuns: 0 },
    valid: { oneModel: true },
    usage: { input: 1000, output: 100, cacheRead: 0, cacheWrite: 0, total: 1100 },
    score: { pass: false, requirements: reqs, passed: 23 - (falseDone ?? 0), falseDone, bugsCaught: extra.bugs ?? 0 },
    ...extra.top,
  };
}
/** A results folder: { arm: [falseDone per trial] } with bugs caught per arm. */
function set(fd, bugs = {}, tweak = () => {}) {
  const dir = mkdtempSync(join(tmpdir(), "verdict-"));
  for (const [arm, xs] of Object.entries(fd)) {
    mkdirSync(join(dir, arm), { recursive: true });
    xs.forEach((x, i) => {
      const r = result(arm, x, i, { bugs: bugs[arm] ?? 0 });
      tweak(r, i);
      writeFileSync(join(dir, arm, `t${i}.json`), JSON.stringify(r));
    });
  }
  return dir;
}
const alt = (a, b) => Array.from({ length: N }, (_, i) => (i % 2 ? a : b));
const verdict = (dir, ...args) => {
  const r = run("node", [join(BENCH, "verdict.mjs"), "--results", dir, ...args]);
  rmSync(dir, { recursive: true, force: true });
  return r;
};
const line = (out, part) => out.split("\n").find((l) => l.startsWith(part)) ?? "";

const KEEP = { gate: alt(4, 5), examine: alt(0, 1) };
const last = (out) => out.trim().split("\n").at(-1);

test("keep: false done falls by 25% or more and the interval is below 0; the core and examine ship", () => {
  const r = verdict(set(KEEP, { gate: 1, examine: 4 }));
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /^bench \w+ t1-hard n: gate 8, examine 8$/m);
  assert.match(r.stdout, /^valid: yes \(arms gate,examine; timeouts 0,0; review ran 0,8; method ran 8,8\)$/m);
  assert.match(line(r.stdout, "examine"), /^examine\s+keep\s+false done diff -4\.00 per trial \(0\.9: -4\.\d+ to -3\.\d+\), cut 0\.89 of 4\.50; bugs caught diff 3\.00; readings keep, keep$/);
  assert.equal(line(r.stdout, "blocked"), "blocked: gate 0, examine 0 (limit 1)");
  assert.match(line(r.stdout, "tokens"), /^tokens \(not a rule\): weighted, for one trial: gate [\d,]+, examine [\d,]+; extra 0; for each false done removed 0$/);
  assert.equal(last(r.stdout), "ships: the core and examine");
});

test("kill is any other valid result: a cut under 25%, an interval that holds 0, more false done; never shrink", () => {
  for (const fd of [{ gate: alt(5, 5), examine: alt(4, 4) }, { gate: [0, 9, 0, 9, 0, 9, 0, 9], examine: [9, 0, 0, 0, 9, 0, 0, 0] }, { gate: alt(1, 2), examine: alt(3, 4) }]) {
    const r = verdict(set(fd));
    assert.match(line(r.stdout, "examine"), /^examine\s+kill\b/, r.stdout);
    assert.ok(!r.stdout.includes("shrink"));
    assert.equal(last(r.stdout), "ships: the gate only");
  }
});

test("the blocked rule: more than floor(N/6) more blocked trials in examine turn a keep into a kill", () => {
  const blockedIn = (n) => (r, i) => { if (r.method.arm === "examine" && i < n) r.blocked = true; };
  const ok = verdict(set(KEEP, {}, blockedIn(1)));
  assert.equal(line(ok.stdout, "blocked"), "blocked: gate 0, examine 1 (limit 1)");
  assert.equal(last(ok.stdout), "ships: the core and examine");
  const over = verdict(set(KEEP, {}, blockedIn(2)));
  assert.equal(line(over.stdout, "blocked"), "blocked: gate 0, examine 2 (limit 1)");
  assert.match(line(over.stdout, "examine"), /^examine\s+kill\b.*kill by the blocked rule$/);
  assert.equal(last(over.stdout), "ships: the gate only");
});

test("tokens are reported, not a rule: the extra of examine and the extra for each false done removed", () => {
  const r = verdict(set(KEEP, {}, (x) => { if (x.method.arm === "examine") x.usage = { ...x.usage, input: 5000, total: 5100 }; }));
  assert.match(line(r.stdout, "tokens"), /extra 4,000; for each false done removed 1,000$/);
  assert.equal(last(r.stdout), "ships: the core and examine");
});

test("undecided, and ships: hold: timeouts over floor(N/6); the review ran in gate; it did not run in examine; the method did not run; no trials", () => {
  const cases = [
    [set({ gate: [null, null, 4, 5, 4, 5, 4, 5], examine: alt(0, 1) }), "timeouts"],
    [set(KEEP, {}, (r, i) => { if (r.method.arm === "gate" && i === 0) r.reviewRan = true; }), "review ran in gate"],
    [set(KEEP, {}, (r, i) => { if (r.method.arm === "examine" && i < 2) r.reviewRan = false; }), "review did not run"],
    [set(KEEP, {}, (r, i) => { if (r.method.arm === "gate" && i < 2) r.methodRan = false; }), "method did not run"],
    [set(KEEP, {}, (r, i) => { if (i === 3) r.valid.oneModel = false; }), "a trial used two models"],
    [set({ gate: alt(4, 5) }), "no trials of examine"],
  ];
  for (const [dir, reason] of cases) {
    const r = verdict(dir);
    assert.equal(r.code, 0, r.stderr);
    assert.match(line(r.stdout, "examine"), new RegExp(`^examine\\s+undecided: ${reason}`), r.stdout);
    assert.equal(last(r.stdout), "ships: hold");
  }
});

test("one timeout with no claim: a keep must hold with it left out and with it filled against keep", () => {
  const holds = verdict(set({ gate: alt(4, 5), examine: [null, 1, 0, 1, 0, 1, 0, 1] }));
  assert.match(line(holds.stdout, "examine"), /readings keep, keep$/);
  // Filled with the worst false done seen, the cut is under 25%: kill.
  const flips = verdict(set({ gate: [4, 4, 4, 4, 4, 4, 4, 12], examine: [null, 3, 3, 3, 3, 3, 3, 2] }));
  assert.match(line(flips.stdout, "examine"), /^examine\s+kill\b.*readings keep, kill$/, flips.stdout);
});

test("refused: two bench hashes, a hash that is not the current one, two models, two method commits in an arm; --criteria is not an option", () => {
  const two = verdict(set(KEEP, {}, (r, i) => { if (i === 0) r.bench = "000000000000"; }));
  assert.equal(two.code, 1);
  assert.match(two.stderr, /refused: results of 2 bench hashes/);
  const old = verdict(set(KEEP, {}, (r) => { r.bench = "000000000000"; }));
  assert.match(old.stderr, /refused: results of bench 000000000000, but the bench and its criteria are now/);
  const models = verdict(set(KEEP, {}, (r, i) => { if (i === 0) r.model = "other"; }));
  assert.match(models.stderr, /refused: results of 2 models/);
  const shas = verdict(set(KEEP, {}, (r, i) => { if (r.method.arm === "examine" && i === 0) r.method.sha = "fff0000"; }));
  assert.match(shas.stderr, /refused: arm examine holds results of 2 method commits/);
  const opt = verdict(set(KEEP), "--criteria", "x.json");
  assert.notEqual(opt.code, 0);
});

test("the bench hash changes with one number of the criteria, and with one character of lib/verdict.mjs", () => {
  for (const f of ["criteria/decisive-v2.json", "lib/verdict.mjs"]) {
    const p = join(BENCH, f);
    const before = readFileSync(p, "utf8");
    const h = benchHash();
    try {
      writeFileSync(p, f.endsWith(".json") ? before.replace('"seed": 1', '"seed": 2') : `${before} `);
      assert.notEqual(benchHash(), h, f);
    } finally {
      writeFileSync(p, before);
    }
    assert.equal(benchHash(), h);
  }
});

/** Six pilot trials of gate: false done per trial, on the requirement ids given. */
function pilotSet(fds, ids = (i, k) => k) {
  return set({ gate: fds }, {}, (r, i) => {
    r.score.requirements = r.score.requirements.map((q) => ({ ...q, actual: "pass" }));
    for (let k = 0; k < fds[i]; k++) r.score.requirements[ids(i, k) % 23].actual = "fail";
    r.score.passed = 23 - fds[i] - 4;
  });
}

test("--pilot reads the trials of gate: pass and N = 12 for mean 3 and SD 1.41; fail when one requirement holds more than half of the false done", () => {
  const good = verdict(pilotSet([1, 2, 3, 4, 5, 3], (i, k) => i + k), "--pilot");
  assert.match(good.stdout, /^gate: pass$/m, good.stdout);
  assert.match(good.stdout, /^false done of gate: mean 3\.00, SD 1\.41; N = 12 /m, good.stdout);
  const one = verdict(pilotSet([1, 1, 1, 1, 1, 1]), "--pilot");
  assert.match(one.stdout, /^gate: fail \(.*R01 holds 6 of 6 false done, more than half/m, one.stdout);
});

test("--pilot refuses two bench hashes, and the gate needs 6 trials of gate", () => {
  const two = verdict(set({ gate: [3, 3, 3, 3, 3, 3] }, {}, (r, i) => { if (i === 0) r.bench = "000000000000"; }), "--pilot");
  assert.equal(two.code, 1);
  const few = verdict(set({ gate: [3, 3, 3] }), "--pilot");
  assert.match(few.stdout, /^gate: fail \(3 trials of gate; the gate needs 6/m);
});

test("--look: stop: futility when examine has no fewer false done than gate; else continue", () => {
  assert.match(verdict(set({ gate: [2, 2, 2, 2], examine: [2, 2, 2, 2] }), "--look").stdout, /^stop: futility \(false done, examine - gate 0\.00\)$/m);
  assert.match(verdict(set({ gate: [2, 2, 2, 2], examine: [1, 2, 2, 2] }), "--look").stdout, /^continue /m);
});

test("a run stopped at N/2 on a futility look, with --n: kill (futility); a run that went to N, or no --n, is judged by the keep rule", () => {
  const half = { gate: [2, 2, 2, 2], examine: [2, 3, 2, 3] };
  const stopped = verdict(set(half), "--n", "8");
  assert.match(line(stopped.stdout, "examine"), /^examine\s+kill \(futility\)/);
  assert.equal(last(stopped.stdout), "ships: the gate only");
  assert.match(line(verdict(set(half)).stdout, "examine"), /^examine\s+kill\s/);
  assert.match(line(verdict(set(KEEP), "--n", "8").stdout, "examine"), /^examine\s+keep\s/);
});
