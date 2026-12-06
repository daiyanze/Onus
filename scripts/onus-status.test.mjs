import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { blockedReason, resultLine, status, statusAll } from "./onus-more.mjs";

const PASS = "# Evidence: x\n\n**pass** · 1 of 1 checks pass · head abc1234 · plan def5678 · lock 0123456789ab\n";
const BLOCKED_EVIDENCE = "# Evidence: x\n\n**blocked: see BLOCKED.md** · 0 of 1 checks pass · head abc1234 · plan def5678 · lock 0123456789ab\n";

/**
 * A repository: `main` with the merged request `old`; `sprint/s1` from main with r1 merged into it; onus/r2 with a
 * lock and passing evidence; onus/r3 with a lock only; onus/r4 with no lock; onus/b1 from main, locked and blocked.
 * The lock and the evidence are written by hand: `onus status` reads only that they are there and what they say.
 */
function repo({ r2Verified = true } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-status-")));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (m) => { git("add", "-A"); git("commit", "-q", "-m", m); };
  const lock = (s) => { put(`acceptance/${s}/REQUEST.md`, `${s}\n`); put(`acceptance/${s}/LOCK.json`, "{}\n"); commit(`${s}: plan`); };
  const done = (s) => { put(`${s}.txt`, "x\n"); commit(`${s}: work`); put(`evidence/${s}.md`, PASS); commit(`${s}: evidence`); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("README.md", "x\n");
  commit("base");
  git("checkout", "-q", "-b", "onus/old"); lock("old"); done("old");
  git("checkout", "-q", "main"); git("merge", "-q", "--no-ff", "-m", "m", "onus/old");
  git("checkout", "-q", "-b", "sprint/s1"); put("s1.txt", "x\n"); commit("s1");
  git("checkout", "-q", "-b", "onus/r1"); lock("r1"); done("r1");
  git("checkout", "-q", "sprint/s1"); git("merge", "-q", "--no-ff", "-m", "m", "onus/r1");
  git("checkout", "-q", "-b", "onus/r2", "sprint/s1"); lock("r2"); if (r2Verified) done("r2");
  git("checkout", "-q", "-b", "onus/r3", "sprint/s1"); lock("r3");
  git("checkout", "-q", "-b", "onus/r4", "sprint/s1"); put("acceptance/r4/REQUEST.md", "r4\n"); commit("r4: request");
  git("checkout", "-q", "-b", "onus/b1", "main"); lock("b1");
  put("acceptance/b1/BLOCKED.md", "criterion: 1\nmissing: the vendor key\ntried: a stub\n"); put("evidence/b1.md", BLOCKED_EVIDENCE); commit("b1: blocked");
  git("checkout", "-q", "sprint/s1");
  return { root, git, done: () => rmSync(root, { recursive: true, force: true }) };
}

const row = (out, name) => out.find((l) => l.startsWith(`${name}: `));

test("status: one line for each request of the sprint branch, with its state, then the next action", () => {
  const f = repo();
  try {
    const out = status(f.root);
    assert.deepEqual(out.slice(0, -1).map((l) => l.split(" (")[0]), ["r1: merged", "r2: verified", "r3: locked", "r4: not locked"]);
    assert.match(row(out, "r2"), /pass · 1 of 1 checks pass/);
    assert.equal(row(out, "old"), undefined, "a request merged into main is not a request of the sprint");
    assert.equal(row(out, "b1"), undefined, "a branch from main is not a request of the sprint");
    assert.match(out.at(-1), /^next: merge onus\/r2 into sprint\/s1/);
  } finally { f.done(); }
});

test("status: the next action names the first locked request when none is verified", () => {
  const f = repo({ r2Verified: false });
  try {
    const out = status(f.root);
    assert.match(row(out, "r2"), /^r2: locked$/);
    assert.match(out.at(-1), /^next: continue the writer of r2 on onus\/r2/);
    f.git("checkout", "-q", "main");
    assert.match(status(f.root).at(-1), /^next: no request on main/);
  } finally { f.done(); }
});

test("status --all: one line for each lock in the work tree or at the head of onus/<sprint>, with the evidence and the BLOCKED.md reason", () => {
  const f = repo();
  try {
    const out = statusAll(f.root);
    assert.deepEqual(out.map((l) => l.split(":")[0]), ["b1", "old", "r1", "r2", "r3"]);
    assert.match(row(out, "b1"), /^b1: locked on onus\/b1 · blocked: see BLOCKED\.md · 0 of 1 checks pass · head abc1234 · waits for: the vendor key$/);
    assert.match(row(out, "old"), /^old: merged on onus\/old · pass · 1 of 1/);
    assert.match(row(out, "r3"), /^r3: locked on onus\/r3 · no evidence$/);
    f.git("branch", "-q", "-D", "onus/old");
    assert.match(row(statusAll(f.root), "old"), /^old: merged in the work tree · pass · 1 of 1/);
  } finally { f.done(); }
});

test("status and status --all write no file, in the work tree or in the git folder", () => {
  const f = repo();
  try {
    const files = (dir = f.root) => readdirSync(dir, { recursive: true }).map(String).filter((p) => p !== join(".git", "index")).sort()
      .map((p) => `${p}:${statSync(join(dir, p)).isFile() ? readFileSync(join(dir, p), "utf8").length : "d"}`).join("\n");
    const before = files();
    status(f.root);
    statusAll(f.root);
    assert.equal(files(), before);
  } finally { f.done(); }
});

test("status: the result line of an evidence file, and the reason of a BLOCKED.md", () => {
  assert.equal(resultLine(PASS), "pass · 1 of 1 checks pass · head abc1234");
  assert.equal(resultLine("no result here"), null);
  assert.equal(blockedReason("criterion: 2\nmissing: a key\ntried: x\n"), "a key");
  assert.equal(blockedReason("criterion: the second file\n"), "the second file");
  assert.equal(blockedReason(null), null);
});
