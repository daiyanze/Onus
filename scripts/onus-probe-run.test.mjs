// `onus probe`: the files of the work of a sprint that no check depends on (scripts/onus-probe.mjs). Each rule here has its test.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { lock, runCheck, verify } from "./onus.mjs";
import { fileUnits, probe, probeSprint, sprintWork } from "./onus-probe.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "onus.mjs");
const HELLO = 'grep -q hello a.txt && echo "a.txt says hello"\n';

/** A repository with a.txt and b.txt on main, and the branch `work` checked out. */
function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-probe-run-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("a.txt", "nothing yet\n");
  put("b.txt", "b, old\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  /** Sprint `sprint` with `checks`: the lock, the plan commit, the work (`files`), verify (it must pass) and the evidence commit. */
  const sprint = (name, checks, files) => {
    put(`acceptance/${name}/REQUEST.md`, `Sprint ${name}.\n`);
    for (const [file, text] of Object.entries(checks)) put(`acceptance/${name}/${file}`, text);
    lock(root, name);
    commit(`plan: ${name}`);
    for (const [file, text] of Object.entries(files)) put(file, text);
    commit(`work: ${name}`);
    assert.equal(verify(root, name).result, "pass");
    commit(`evidence: ${name}`);
  };
  return { root, git, put, commit, sprint, done: () => rmSync(root, { recursive: true, force: true }) };
}

test("probe: the work is the diff from the plan commit to the first evidence commit, with no acceptance/, evidence/ and notes/", () => {
  const f = fixture();
  try {
    f.sprint("s1", { "1-hello.sh": HELLO }, { "a.txt": "hello\n", "b.txt": "b, new\n", "c.txt": "c\n", "notes/s1.md": "A note.\n" });
    f.put("late.txt", "late\n");
    f.commit("later");
    const w = sprintWork(f.root, "s1");
    assert.equal(w.plan, f.git("log", "--format=%H", "--grep", "^plan: s1"));
    assert.equal(w.done, f.git("log", "--format=%H", "--grep", "^evidence: s1"));
    assert.deepEqual(w.files, [{ path: "a.txt", added: false }, { path: "b.txt", added: false }, { path: "c.txt", added: true }]);
    assert.match(sprintWork(f.root, "s2").skipped, /no commit adds its LOCK\.json/);
  } finally { f.done(); }
});

test("probe: with no evidence commit after the plan commit, the work is not known and the sprint is skipped", () => {
  const f = fixture();
  try {
    f.put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
    f.put("acceptance/s1/1-hello.sh", HELLO);
    lock(f.root, "s1");
    f.commit("plan: s1");
    assert.match(sprintWork(f.root, "s1").skipped, /no commit after the plan commit holds evidence\/s1\.md/);
  } finally { f.done(); }
});

test("probe: a changed file goes back to the plan commit, a new file is removed, and each comes back as it is at the head", () => {
  const f = fixture();
  try {
    f.sprint("s1", { "1-hello.sh": HELLO }, { "a.txt": "hello\n", "dir/new.txt": "new\n" });
    const units = fileUnits(sprintWork(f.root, "s1"));
    assert.deepEqual(units.map((u) => u.name), ["a.txt", "dir/new.txt"]);
    units[0].back(f.root);
    assert.equal(readFileSync(join(f.root, "a.txt"), "utf8"), "nothing yet\n");
    units[0].again(f.root);
    assert.equal(readFileSync(join(f.root, "a.txt"), "utf8"), "hello\n");
    units[1].back(f.root);
    assert.equal(existsSync(join(f.root, "dir/new.txt")), false);
    units[1].again(f.root);
    assert.equal(readFileSync(join(f.root, "dir/new.txt"), "utf8"), "new\n");
    assert.equal(f.git("status", "--porcelain"), "");
  } finally { f.done(); }
});

test("probe: the checks run quick ones first (by their time at the head), up to the first one that fails", () => {
  const f = fixture();
  try {
    f.sprint("s1", { "1-slow.sh": `sleep 0.3\n${HELLO}`, "2-quick.sh": HELLO }, { "a.txt": "hello\n", "extra.txt": "x\n" });
    const calls = [];
    const spy = (dir, file, ms) => { const r = runCheck(dir, file, ms); calls.push(`${file.split("/").pop()} ${readFileSync(join(dir, "a.txt"), "utf8").trim()}`); return r; };
    const r = probeSprint(f.root, f.root, "s1", { runCheck: spy });
    assert.deepEqual(r.free, ["extra.txt"]);
    assert.equal(r.units, 2);
    // The first run (both, at the head); a.txt back: the quick check alone; extra.txt removed: quick, then slow.
    assert.deepEqual(calls, ["1-slow.sh hello", "2-quick.sh hello", "2-quick.sh nothing yet", "2-quick.sh hello", "1-slow.sh hello"]);
  } finally { f.done(); }
});

test("probe: a sprint with a check that fails at the head is skipped, and no unit goes back", () => {
  const f = fixture();
  try {
    f.sprint("s1", { "1-hello.sh": HELLO }, { "a.txt": "hello\n", "extra.txt": "x\n" });
    f.put("a.txt", "goodbye\n");
    f.commit("break a.txt");
    let backs = 0;
    const units = (w) => fileUnits(w).map((u) => ({ ...u, back: (d) => { backs++; u.back(d); } }));
    const r = probeSprint(f.root, f.root, "s1", { runCheck, units });
    assert.match(r.skipped, /1-hello\.sh fails at the head; the probe is for a sprint that passes/);
    assert.equal(backs, 0);
  } finally { f.done(); }
});

test("probe: the report gives the count and the paths; no project test runs; the repository and its worktrees do not change", () => {
  const f = fixture();
  const log = `${f.root}.log`;
  try {
    f.put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
    f.put("acceptance/s1/1-hello.sh", HELLO);
    lock(f.root, "s1", { tests: `echo ran >> "${log}"` });
    f.commit("plan: s1");
    f.put("a.txt", "hello\n");
    f.put("b.txt", "b, new\n");
    f.put("extra.txt", "x\n");
    f.commit("work");
    assert.equal(verify(f.root, "s1").result, "pass");
    f.commit("evidence");
    const ran = readFileSync(log, "utf8");
    const before = [f.git("rev-parse", "HEAD"), f.git("status", "--porcelain", "--ignored"), f.git("worktree", "list", "--porcelain")];
    const said = [];
    const out = probe(f.root, ["s1"], { runCheck, say: (l) => said.push(l) });
    assert.deepEqual(out.s1.free, ["b.txt", "extra.txt"]);
    assert.match(said[0], /^probe: s1: 2 of 3 files of the work have no check that depends on them \(\d+\.\d s\)$/);
    assert.deepEqual(said.slice(1), ["  b.txt", "  extra.txt"]);
    assert.equal(readFileSync(log, "utf8"), ran);
    assert.deepEqual([f.git("rev-parse", "HEAD"), f.git("status", "--porcelain", "--ignored"), f.git("worktree", "list", "--porcelain")], before);
  } finally { f.done(); rmSync(log, { force: true }); }
});

test("probe: a setup that fails skips each sprint with the fault that names the copy", () => {
  const f = fixture();
  try {
    f.sprint("s1", { "1-hello.sh": HELLO }, { "a.txt": "hello\n" });
    const said = [];
    const out = probe(f.root, ["s1"], { runCheck, setup: "exit 4", say: (l) => said.push(l) });
    assert.match(out.s1.skipped, /^the setup failed in the copy \S*onus-probe-\S+ \(exit 4\)/);
    assert.match(said[0], /^probe: s1: skipped: the setup failed/);
    assert.equal(f.git("worktree", "list").split("\n").length, 1);
  } finally { f.done(); }
});

test("probe: the command line gives exit 0, with a sprint, with --base (each sprint the diff touches), and for a sprint that fails", () => {
  const f = fixture();
  try {
    f.sprint("s1", { "1-hello.sh": HELLO }, { "a.txt": "hello\n", "one.txt": "1\n" });
    f.sprint("s2", { "1-bee.sh": 'grep -q bee b.txt && echo "b.txt says bee"\n' }, { "b.txt": "bee\n", "two.txt": "2\n" });
    const cli = (...args) => spawnSync("node", [CLI, "probe", ...args], { cwd: f.root, encoding: "utf8" });
    const base = cli("--base", "main");
    assert.equal(base.status, 0, base.stderr);
    assert.match(base.stdout, /^probe: s1: 1 of 2 files .*\n {2}one\.txt\nprobe: s2: 1 of 2 files .*\n {2}two\.txt\n$/);
    f.put("a.txt", "goodbye\n");
    f.commit("break a.txt");
    const one = cli("s1");
    assert.equal(one.status, 0, one.stderr);
    assert.match(one.stdout, /^probe: s1: skipped: 1-hello\.sh fails at the head/);
    assert.equal(cli().status, 1);
  } finally { f.done(); }
});
