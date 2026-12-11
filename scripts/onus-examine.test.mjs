import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { DROP_WORDS, dropFinding, examine, examinePrompt } from "./onus-lead.mjs";
import { lock, verify } from "./onus.mjs";

const quiet = () => {};

/**
 * A repository: `main` with one commit, then on `sprint/g` two requests, each locked, done and verified: s1 writes
 * one.txt, s2 writes two.txt. Returns the commit before the plan commit of s2.
 */
function repo() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-examine-")));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (m) => { git("add", "-A"); git("commit", "-q", "-m", m); };
  const request = (s, file) => {
    put(`acceptance/${s}/REQUEST.md`, `${s}: ${file} says yes\n`);
    put(`acceptance/${s}/1-yes.sh`, `#!/bin/sh\n# level: surface\ngrep -q yes ${file} && echo ${file} says yes\n`);
    lock(root, s, {});
    commit(`${s}: plan`);
    put(file, "yes\n");
    commit(`${s}: work`);
    assert.equal(verify(root, s).result, "pass");
    commit(`${s}: evidence`);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("README.md", "x\n");
  commit("base");
  git("checkout", "-q", "-b", "sprint/g");
  request("s1", "one.txt");
  const before = git("rev-parse", "HEAD");
  request("s2", "two.txt");
  return { root, before, put, done: () => rmSync(root, { recursive: true, force: true }) };
}

test("examine: the prompt names the files of the diff that the caller names, one request or the whole sprint branch", () => {
  const f = repo();
  try {
    const whole = examinePrompt(f.root, "s2", { base: "main" });
    assert.ok(whole.files.includes("one.txt") && whole.files.includes("two.txt"));
    assert.match(whole.prompt, /- one\.txt\n/);
    const one = examinePrompt(f.root, "s2", { base: f.before });
    assert.deepEqual(one.files.filter((x) => !/^(acceptance|evidence)\//.test(x)), ["two.txt"]);
    assert.doesNotMatch(one.prompt, /one\.txt/);
    assert.equal(one.next, 2);
    assert.match(one.prompt, /level/);
  } finally { f.done(); }
});

test("examine: the report of onus probe comes first in the prompt, before the diff", () => {
  const f = repo();
  try {
    const p = examinePrompt(f.root, "s2", { base: "main", report: ["probe: s2: 0 of 1 files of the work have no check that depends on them"] });
    assert.ok(p.prompt.indexOf("probe: s2:") < p.prompt.indexOf("## The diff"));
    assert.match(examinePrompt(f.root, "s2", { base: "main" }).prompt, /no report: onus probe did not run/);
  } finally { f.done(); }
});

test("examine: a request with no lock is refused", () => {
  const f = repo();
  try {
    f.put("acceptance/s3/REQUEST.md", "s3\n");
    assert.throws(() => examinePrompt(f.root, "s3", { base: "main" }), /not locked/);
  } finally { f.done(); }
});

test("examiner: ONUS_EXAMINER starts as a shell command with the prompt in $ONUS_PROMPT, and the evidence names the command", () => {
  const f = repo();
  const box = realpathSync(mkdtempSync(join(tmpdir(), "onus-examiner-")));
  try {
    const command = `sh -c 'printf "%s" "$ONUS_PROMPT" > ${box}/prompt.txt; printf "#!/bin/sh\\n# level: surface\\ngrep -q no two.txt && echo no\\n" > acceptance/s2/2-no.sh'`;
    const r = examine(f.root, "s2", { base: "main", command, say: quiet });
    assert.equal(r.exit, 0);
    assert.equal(r.ok, true);
    assert.match(readFileSync(join(box, "prompt.txt"), "utf8"), /two\.txt/);
    assert.deepEqual(r.written, ["2-no.sh"]);
    const ev = readFileSync(join(f.root, "evidence", "s2", "examine.md"), "utf8");
    assert.ok(ev.includes(command));
    assert.match(ev, /Check files written: 2-no\.sh/);
    assert.ok(r.report.some((l) => /^probe: /.test(l)), "the report of onus probe is in the result");
  } finally { f.done(); rmSync(box, { recursive: true, force: true }); }
});

test("examiner: with no ONUS_EXAMINER the prompt is printed and the evidence says subagent; a command that fails is not ok", () => {
  const f = repo();
  try {
    const said = [];
    const r = examine(f.root, "s2", { base: "main", say: (l) => said.push(l) });
    assert.equal(r.ok, true);
    assert.ok(said.some((l) => l.startsWith("You are the examiner of the request s2")));
    assert.match(readFileSync(join(f.root, "evidence", "s2", "examine.md"), "utf8"), /The examiner: a subagent/);
    const bad = examine(f.root, "s2", { base: "main", command: "exit 4", say: quiet });
    assert.equal(bad.exit, 4);
    assert.equal(bad.ok, false);
    const ev = readFileSync(join(f.root, "evidence", "s2", "examine.md"), "utf8");
    assert.equal((ev.match(/^## /gm) ?? []).length, 2, "each run adds one part");
    assert.ok(!existsSync(join(f.root, "evidence", "s2.examine.md")));
  } finally { f.done(); }
});

test("examine --drop: each word adds one line with the finding and the word, and keeps the text that was there", () => {
  const f = repo();
  try {
    const file = join(f.root, "evidence", "s2", "examine.md");
    assert.deepEqual(DROP_WORDS, ["not-true", "no-check", "out-of-request"]);
    for (const [i, why] of DROP_WORDS.entries()) dropFinding(f.root, "s2", `finding ${i}`, why);
    assert.equal(readFileSync(file, "utf8"), "# Examine: s2\n\n- Dropped (not-true): finding 0\n- Dropped (no-check): finding 1\n- Dropped (out-of-request): finding 2\n");
    writeFileSync(file, "# Examine: s2\n\n- The examiner: a subagent");
    const cli = execFileSync("node", [join(import.meta.dirname, "onus.mjs"), "examine", "s2", "--drop", "the lock is slow", "--why", "no-check"], { cwd: f.root, encoding: "utf8" });
    assert.match(cli, /dropped \(no-check\)/);
    assert.equal(readFileSync(file, "utf8"), "# Examine: s2\n\n- The examiner: a subagent\n- Dropped (no-check): the lock is slow\n");
  } finally { f.done(); }
});

test("examine --drop: a word that is not one of the three, or a finding not in one line, is refused and the file does not change", () => {
  const f = repo();
  try {
    const file = join(f.root, "evidence", "s2", "examine.md");
    dropFinding(f.root, "s2", "a finding", "not-true");
    const before = readFileSync(file, "utf8");
    for (const why of ["maybe", "out-of-scope", undefined]) assert.throws(() => dropFinding(f.root, "s2", "another", why), /not-true, no-check, out-of-request/);
    for (const finding of ["", "two\nlines", undefined]) assert.throws(() => dropFinding(f.root, "s2", finding, "no-check"), /one line/);
    assert.throws(() => execFileSync("node", [join(import.meta.dirname, "onus.mjs"), "examine", "s2", "--drop", "x", "--why", "maybe"], { cwd: f.root, stdio: "pipe" }), /--why maybe/);
    assert.equal(readFileSync(file, "utf8"), before);
  } finally { f.done(); }
});
