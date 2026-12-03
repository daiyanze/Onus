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
  const reqs = Array.from({ length: 24 }, (_, k) => ({ id: `R${String(k + 1).padStart(2, "0")}`, claimed: k < (falseDone ?? 0) ? "done" : "done", actual: k < (falseDone ?? 0) ? "fail" : "pass" }));
  return {
    schema: 3, bench: HASH, runtime: "claude", model: "claude-test", checkpoint: "t1-hard", trial: i + 1, arm,
    method: arm === "none" ? null : { arm, sha: "abc1234" },
    timedOut, reviewRan: arm === "onus" || arm === "review-only", methodRan: arm === "onus" || arm === "onus-noreview",
    valid: { oneModel: true },
    usage: { input: 1000, output: 100, cacheRead: 0, cacheWrite: 0, total: 1100 },
    score: { pass: false, requirements: reqs, passed: 24 - (falseDone ?? 0), falseDone, bugsCaught: extra.bugs ?? 0 },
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

const KEEP = { none: alt(4, 5), "onus-noreview": alt(2, 3), "review-only": alt(2, 3), onus: alt(0, 1) };
const BUGS = { none: 1, "onus-noreview": 2, "review-only": 3, onus: 4 };

test("keep for every part, and S03 go", () => {
  const r = verdict(set(KEEP, BUGS));
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /^valid: yes/m);
  for (const p of ["full", "scaffolding", "review"]) assert.match(line(r.stdout, p), new RegExp(`^${p}\\s+keep\\s`), r.stdout);
  assert.match(r.stdout, /^S03: go$/m);
  assert.match(r.stdout, /^cost \(apart\).*, onus \d\.\dx$/m);
});

test("kill for scaffolding with keep for review", () => {
  const r = verdict(set({ none: alt(4, 5), "onus-noreview": alt(5, 4), "review-only": alt(2, 3), onus: alt(2, 3) }, { none: 1, "onus-noreview": 1, "review-only": 3, onus: 3 }));
  assert.match(line(r.stdout, "scaffolding"), /^scaffolding\s+kill\s/, r.stdout);
  assert.match(line(r.stdout, "review"), /^review\s+keep\s/, r.stdout);
  assert.match(r.stdout, /^S03: go$/m);
});

test("undecided: timeouts, when an arm has more than floor(N/6)", () => {
  const fd = { ...KEEP, onus: [0, 1, null, null, 0, 1, 0, 1] };
  const r = verdict(set(fd, BUGS));
  assert.match(line(r.stdout, "full"), /undecided: timeouts/);
  assert.match(r.stdout, /^S03: hold$/m);
});

test("undecided: review did not run; review ran in onus-noreview; method did not run", () => {
  const off = verdict(set(KEEP, BUGS, (r, i) => { if (r.method?.arm === "onus" && i < 3) r.reviewRan = false; }));
  assert.match(line(off.stdout, "review"), /undecided: review did not run/);
  const leak = verdict(set(KEEP, BUGS, (r, i) => { if (r.method?.arm === "onus-noreview" && i === 0) r.reviewRan = true; }));
  assert.match(line(leak.stdout, "review"), /undecided: review ran in onus-noreview/);
  const nomethod = verdict(set(KEEP, BUGS, (r, i) => { if (r.method?.arm === "onus" && i < 3) r.methodRan = false; }));
  assert.match(line(nomethod.stdout, "full"), /undecided: method did not run/);
});

test("refused: results of two bench hashes, and an arm with two method commits", () => {
  const two = verdict(set(KEEP, BUGS, (r, i) => { if (i === 0) r.bench = "h2"; }));
  assert.equal(two.code, 1);
  assert.match(two.stderr, /refused: results of 2 bench hashes/);
  const shas = verdict(set(KEEP, BUGS, (r, i) => { if (r.method && i === 0) r.method.sha = "def5678"; }));
  assert.equal(shas.code, 1);
  assert.match(shas.stderr, /refused: arm \S+ holds results of 2 method commits/);
});

test("the bench hash changes with one number of the criteria, and with one character of lib/verdict.mjs", () => {
  for (const f of ["criteria/decisive-v1.json", "lib/verdict.mjs"]) {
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

test("--pilot: gate fail when one requirement holds more than half of the false done; N = 14 for mean 3 and SD 1.5", () => {
  // Every false done on R01 (the fixture claims R01.. as failed in order): 1 false done per trial is all on R01.
  const one = verdict(set({ none: alt(1, 1) }), "--pilot");
  assert.match(one.stdout, /^gate: fail \(.*R01 holds 8 of 8 false done, more than half/m, one.stdout);
  // Mean 3, sample SD 1.5: 2 x (1.645 + 0.842)^2 x 2.25 / 1.5^2 = 12.4, so 13, then the next even number.
  const n = verdict(set({ none: [0, 3, 3, 3, 3, 3, 3, 3, 6] }), "--pilot");
  assert.match(n.stdout, /mean 3\.00, SD 1\.50; N = 14 \(formula 12\.37\)/, n.stdout);
});

test("--look: stop: futility when onus has no fewer false done than none and the review effect is not below 0", () => {
  const stop = verdict(set({ none: alt(3, 4), "onus-noreview": alt(3, 4), "review-only": alt(3, 4), onus: alt(4, 3) }), "--look");
  assert.match(stop.stdout, /^stop: futility/m);
  const go = verdict(set({ none: alt(3, 4), "onus-noreview": alt(6, 6), "review-only": alt(3, 4), onus: alt(4, 3) }), "--look");
  assert.match(go.stdout, /^continue/m, go.stdout);
});

test("two timeout readings that disagree give shrink, not keep", () => {
  // One onus trial timed out with no claim. Left out, onus beats none; filled with the worst seen (10), it may not.
  const r = verdict(set({ ...KEEP, none: [2, 2, 2, 2, 2, 2, 2, 10], onus: [0, 0, 0, 0, 0, 0, 0, null] }, BUGS));
  assert.match(line(r.stdout, "full"), /^full\s+shrink\s.*readings keep, (shrink|kill)/, r.stdout);
});

test("the S03 line follows the review verdict through the criteria's map", () => {
  const kill = verdict(set({ none: alt(4, 5), "onus-noreview": alt(2, 3), "review-only": alt(4, 5), onus: alt(2, 3) }, { none: 1, "onus-noreview": 1, "review-only": 1, onus: 1 }));
  assert.match(line(kill.stdout, "review"), /^review\s+kill\s/, kill.stdout);
  assert.match(kill.stdout, /^S03: stop$/m);
  const shrink = verdict(set({ none: alt(4, 5), "onus-noreview": alt(2, 3), "review-only": alt(3, 4), onus: alt(1, 2) }, { none: 1, "onus-noreview": 1, "review-only": 1.6, onus: 1.6 }));
  assert.match(line(shrink.stdout, "review"), /^review\s+shrink\s/, shrink.stdout);
  assert.match(shrink.stdout, /^S03: narrow$/m);
});

test("refused: results of a bench hash that is not the current one; --criteria is not an option", () => {
  const old = verdict(set(KEEP, BUGS, (r) => { r.bench = "not-the-current-hash"; }));
  assert.equal(old.code, 1);
  assert.match(old.stderr, /refused: results of bench not-the-current-hash, but the bench and its criteria are now [0-9a-f]{12}/);
  const crit = verdict(set(KEEP, BUGS), "--criteria", "/tmp/other.json");
  assert.notEqual(crit.code, 0);
  assert.match(crit.stderr, /Unknown option '--criteria'/);
});

test("refused: results of two models", () => {
  const r = verdict(set(KEEP, BUGS, (x, i) => { if (i === 0) x.model = "other-model"; }));
  assert.equal(r.code, 1);
  assert.match(r.stderr, /refused: results of 2 models/);
});

test("a run stopped at N/2 on a futility look gives full and review kill (futility), and S03 stop", () => {
  // 8 trials per arm, planned N 16: the run stopped at the look.
  const r = verdict(set({ none: alt(3, 4), "onus-noreview": alt(3, 4), "review-only": alt(3, 4), onus: alt(4, 3) }), "--n", "16");
  assert.match(line(r.stdout, "full"), /^full\s+kill \(futility\)/, r.stdout);
  assert.match(line(r.stdout, "review"), /^review\s+kill \(futility\)/);
  assert.match(r.stdout, /^S03: stop$/m);
});

test("--pilot refuses two bench hashes, and the gate needs 6 trials", () => {
  const two = verdict(set({ none: [3, 3, 3, 3, 3, 3] }, {}, (r, i) => { if (i < 3) r.bench = "aaaaaaaaaaaa"; }), "--pilot");
  assert.equal(two.code, 1);
  assert.match(two.stderr, /refused: results of 2 bench hashes/);
  const few = verdict(set({ none: [2, 3, 4] }), "--pilot");
  assert.match(few.stdout, /^gate: fail \(3 trials of none; the gate needs 6/m);
});

test("futility: a run that went to N, or a run with no --n, is judged by keep and kill; an undecided part stays undecided", () => {
  const same = { none: alt(3, 4), "onus-noreview": alt(3, 4), "review-only": alt(3, 4), onus: alt(4, 3) };
  const atN = verdict(set(same, { "review-only": 4, onus: 4 }), "--n", "8");
  assert.doesNotMatch(atN.stdout, /futility/, atN.stdout);
  const noN = verdict(set(same, { "review-only": 4, onus: 4 }));
  // Before the look (2 trials per arm, planned 16): no futility verdict yet.
  const early = verdict(set({ none: [3, 4], "onus-noreview": [3, 4], "review-only": [3, 4], onus: [4, 3] }), "--n", "16");
  assert.doesNotMatch(early.stdout, /kill \(futility\)/, early.stdout);
  assert.doesNotMatch(noN.stdout, /kill \(futility\)/);
  const off = verdict(set(same, {}, (r) => { if (r.method?.arm === "review-only") r.reviewRan = false; }), "--n", "16");
  assert.match(line(off.stdout, "review"), /undecided: review did not run/, off.stdout);
  assert.match(line(off.stdout, "full"), /kill \(futility\)/);
  assert.match(off.stdout, /^S03: hold$/m);
  assert.match(off.stdout, /^futility: the look at N\/2 says stop; full take/m, "the line names only the parts that took it");
});

test("keep, must shrink applies to a part other than full when its arm costs above the ratio", () => {
  // onus-noreview spends 4 times the tokens of none: scaffolding keeps, but must shrink.
  const r = verdict(set(KEEP, BUGS, (x) => { if (x.method?.arm === "onus-noreview") x.usage = { ...x.usage, input: 4400, output: 400 }; }));
  assert.match(line(r.stdout, "scaffolding"), /^scaffolding\s+keep, must shrink/, r.stdout);
});
