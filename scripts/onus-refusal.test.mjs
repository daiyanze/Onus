// A run that `refusal` names proves nothing (plan, revision 12, part B, item 7): in the plan proof of `onus ci` the
// sprint is fail, not tamper; in `onus probe` a unit with no check that fails by itself and such a run is "not known".
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { lock, runCheck, verify } from "./onus.mjs";
import { REFUSED_AT_PLAN, ci, refusal as lockRefusal } from "./onus-more.mjs";
import { blocksReport, probe, probeBlocks, probeSprint, refusal } from "./onus-probe.mjs";

const HELLO = 'grep -q hello a.txt && echo "a.txt says hello"\n';
// With `marker` (the work tree only, in .gitignore) the check fails by itself; in a clean copy it ends by the timeout.
const SLOW = `grep -q hello a.txt && { echo "a.txt says hello"; exit 0; }\ntest -f marker && { echo "no hello"; exit 1; }\nexec sleep 5\n`;

function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-refusal-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put(".gitignore", "marker\n");
  put("a.txt", "nothing yet\n");
  put("b.txt", "b, old\n");
  commit("base");
  put("marker", "x\n");
  git("checkout", "-q", "-b", "work");
  const sprint = (checks, files) => {
    put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
    for (const [file, text] of Object.entries(checks)) put(`acceptance/s1/${file}`, text);
    lock(f.root, "s1");
    commit("plan: s1");
    for (const [file, text] of Object.entries(files)) put(file, text);
    commit("work: s1");
    assert.equal(verify(root, "s1").result, "pass");
    commit("evidence: s1");
  };
  const f = { root, git, put, commit, sprint, done: () => rmSync(root, { recursive: true, force: true }) };
  return f;
}

/** runCheck, but a check ends by a timeout when a.txt does not say hello. */
const slowCheck = (dir, file, ms) => {
  const r = runCheck(dir, file, ms);
  return file.endsWith("1-hello.sh") && !readFileSync(join(dir, "a.txt"), "utf8").includes("hello") ? { exit: "timeout", output: "", pass: false } : r;
};

test("refusal: the probe names the same reasons as onus lock", () => {
  for (const exit of ["timeout", "error", "SIGKILL", "SIGTERM", "no result", 0, 1, 2]) assert.equal(refusal({ exit }), lockRefusal({ exit }), String(exit));
  assert.deepEqual(["timeout", "error", "SIGKILL", "no result", 1].map((exit) => refusal({ exit })), ["timeout", "cannot start", "signal", "no output", null]);
});

test("ci: a check that ends by a timeout in the copy of the plan commit makes the sprint fail with its line, and no tamper line", () => {
  const f = fixture();
  try {
    f.sprint({ "1-slow.sh": SLOW }, { "a.txt": "hello\n" });
    const said = [];
    const r = ci(f.root, { base: "main", timeoutMs: 1000, say: (l) => said.push(l) });
    assert.equal(r.result, "fail", said.join("\n"));
    assert.equal(said[0], "ci: s1: fail");
    assert.ok(said.includes(`  FAIL ${REFUSED_AT_PLAN}: 1-slow.sh (timeout)`), said.join("\n"));
    assert.ok(!said.some((l) => /tamper/.test(l)), said.join("\n"));
  } finally { f.done(); }
});

test("probe: a unit whose only check ends by a timeout is not known; a check that fails by itself after it still depends", () => {
  const f = fixture();
  try {
    f.sprint({ "1-hello.sh": HELLO, "2-c.sh": 'test -f c.txt && echo "c.txt is there"\n' }, { "a.txt": "hello\n", "b.txt": "b, new\n", "c.txt": "c\n" });
    const r = probeSprint(f.root, f.root, "s1", { runCheck: slowCheck });
    assert.deepEqual(r.free, ["b.txt"]);
    assert.deepEqual(r.unknown, [{ name: "a.txt", refused: [{ file: "1-hello.sh", why: "timeout" }] }]);
    const said = [];
    probe(f.root, ["s1"], { runCheck: slowCheck, say: (l) => said.push(l) });
    assert.deepEqual(said.slice(1), ["  b.txt", "probe: s1: not known for 1 of 3 files of the work: no check failed by itself, and a run proves nothing", "  a.txt: 1-hello.sh (timeout)"]);
    // A unit with a run that proves nothing and a check that fails by itself: the check depends on it.
    const both = (dir, file, ms) => (file.endsWith("2-c.sh") ? { exit: 1, output: "x", pass: false } : slowCheck(dir, file, ms));
    const r2 = probeSprint(f.root, f.root, "s1", { runCheck: (d, file, ms) => (readFileSync(join(d, "a.txt"), "utf8").includes("hello") ? runCheck(d, file, ms) : both(d, file, ms)) });
    assert.deepEqual([r2.free, r2.unknown], [["b.txt"], []]);
  } finally { f.done(); }
});

test("probe --blocks: a paragraph whose only failing run proves nothing is not known, and that check is not one that passes whatever", () => {
  const order = ["1-a.sh", "2-b.sh"];
  const units = ["p1", "p2", "p3"].map((name) => ({ name, back: () => { at = name; }, again: () => { at = null; } }));
  let at = null;
  const runs = { p1: { "1-a.sh": { exit: "SIGKILL" } }, p2: { "2-b.sh": { exit: 1 } }, p3: {} };
  const fake = (_, file) => { const r = runs[at][file.split("/").pop()]; return r ? { ...r, pass: false } : { exit: 0, pass: true }; };
  const b = probeBlocks("/nowhere", "s1", order, units, { runCheck: fake });
  assert.deepEqual(b.free, ["p3"]);
  assert.deepEqual(b.unknown, [{ name: "p1", refused: [{ file: "1-a.sh", why: "signal" }] }]);
  assert.deepEqual(b.kept, []);
  const said = [];
  blocksReport("s1", b, (l) => said.push(l));
  assert.ok(said.includes("  p1: 1-a.sh (signal)"), said.join("\n"));
});
