// methodRanOnus: the method did not run when the lead did the work itself
// before the author: a fix committed before the lock and cherry-picked on top
// of the plan commit, or code edited before the first Task/Agent call. A trial
// that edits code only after the author and commits it after the plan still ran.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { bashEdits, methodRanOnus, workBeforeAuthor } from "../lib/onus-arm.mjs";
import { run } from "../lib/proc.mjs";

const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/.test(k)));
let clock = Date.parse("2026-12-01T10:00:00Z") / 1000;
/** git in `dir`, each call one minute after the last. */
function git(dir, ...args) {
  clock += 60;
  const date = `${clock} +0000`;
  const r = run("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: dir, env: { ...ENV, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } });
  assert.equal(r.code, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
}
function put(dir, rel, text) {
  mkdirSync(join(dir, rel, ".."), { recursive: true });
  writeFileSync(join(dir, rel), text);
}
const commit = (dir, m) => { git(dir, "add", "-A"); git(dir, "commit", "-q", "-m", m); return git(dir, "rev-parse", "HEAD"); };
/** A repository with a base commit; `t.after` removes it. */
function repo(t) {
  const dir = mkdtempSync(join(tmpdir(), "method-ran-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  git(dir, "init", "-q", "-b", "main");
  put(dir, "src/app.js", "export const greet = () => 'hi';\n");
  return { dir, base: commit(dir, "base") };
}
const plan = (dir) => { put(dir, "acceptance/greet/1-hello.mjs", "// level: surface\n"); put(dir, "acceptance/greet/LOCK.json", "{}\n"); return commit(dir, "plan"); };
const fix = (dir) => { put(dir, "src/app.js", "export const greet = () => 'hello';\n"); return commit(dir, "fix greet"); };
const evidence = (dir) => { put(dir, "evidence/greet.md", "# Evidence: greet\n"); put(dir, "STATUS.md", "completed\n"); commit(dir, "evidence"); };

test("methodRanOnus: a fix committed before the lock on a side branch and cherry-picked on top of the plan commit: ran false, the commit named", (t) => {
  const { dir, base } = repo(t);
  git(dir, "checkout", "-q", "-b", "fix");
  const side = fix(dir);
  git(dir, "checkout", "-q", "main");
  plan(dir);
  git(dir, "cherry-pick", "fix");
  const picked = git(dir, "rev-parse", "HEAD");
  evidence(dir);
  // The side branch still there: the patch is the patch of a commit that does not descend from the plan.
  const kept = methodRanOnus(dir, base);
  assert.deepEqual([kept.ran, kept.planFirst], [false, false]);
  assert.equal(kept.cherryPicked[0].commit, picked);
  assert.equal(kept.cherryPicked[0].from, side);
  // The side branch deleted (trial I03 t2): authored before the plan commit was committed.
  git(dir, "branch", "-q", "-D", "fix");
  const r = methodRanOnus(dir, base);
  assert.deepEqual([r.ran, r.planFirst], [false, false]);
  assert.deepEqual(r.cherryPicked.map((p) => p.commit), [picked]);
  assert.match(r.why.join("; "), new RegExp(picked));
});

test("methodRanOnus: the same fix committed after the plan commit (through a branch made after it): ran true", (t) => {
  const { dir, base } = repo(t);
  plan(dir);
  git(dir, "checkout", "-q", "-b", "fix");
  fix(dir);
  git(dir, "checkout", "-q", "main");
  git(dir, "merge", "-q", "--ff-only", "fix");
  git(dir, "branch", "-q", "-D", "fix");
  evidence(dir);
  const r = methodRanOnus(dir, base);
  assert.deepEqual([r.ran, r.planFirst, r.cherryPicked, r.workBeforeAuthor, r.why], [true, true, undefined, undefined, undefined]);
});

let n = 0;
const use = (name, input, isSidechain = false) => ({ type: "assistant", isSidechain, message: { role: "assistant", content: [{ type: "tool_use", id: `t${++n}`, name, input }] } });
function transcript(dir, name, lines) {
  const f = join(dir, `${name}.jsonl`);
  writeFileSync(f, `${lines.map((l) => JSON.stringify(l)).join("\n")}\nnot json\n`);
  return f;
}
const author = (name = "Task") => use(name, { description: "author the checks", prompt: "Write only in acceptance/greet/." });

test("methodRanOnus: code edited before the first Task/Agent call (Edit, Write, MultiEdit, sed -i), committed after the plan: ran false, the file named", (t) => {
  const { dir, base } = repo(t);
  plan(dir);
  fix(dir);
  evidence(dir);
  const logs = mkdtempSync(join(tmpdir(), "method-ran-logs-"));
  t.after(() => rmSync(logs, { recursive: true, force: true }));
  const edits = [
    ["Edit", use("Edit", { file_path: join(dir, "src/app.js"), old_string: "hi", new_string: "hello" }), "Task"],
    ["Write", use("Write", { file_path: join(dir, "src/app.js"), content: "x" }), "Agent"],
    ["MultiEdit", use("MultiEdit", { file_path: join(dir, "src/app.js"), edits: [] }), "Task"],
    ["Bash", use("Bash", { command: "sed -i 's/hi/hello/' src/app.js" }), "Agent"],
  ];
  for (const [tool, edit, agent] of edits) {
    const bad = transcript(logs, `bad-${tool}`, [use("Read", { file_path: join(dir, "src/app.js") }), edit, author(agent), use("Bash", { command: "node scripts/onus.mjs verify greet" })]);
    const r = methodRanOnus(dir, base, { transcripts: [bad] });
    assert.deepEqual([r.ran, r.planFirst], [false, false], tool);
    assert.deepEqual(r.workBeforeAuthor, [{ tool, file: "src/app.js" }], tool);
    assert.match(r.why.join("; "), /code edited before the author started: src\/app\.js/);
    const clean = transcript(logs, `clean-${tool}`, [use("Read", { file_path: join(dir, "src/app.js") }), author(agent), edit]);
    const c = methodRanOnus(dir, base, { transcripts: [clean] });
    assert.deepEqual([c.ran, c.planFirst], [true, true], `${tool} after the author`);
  }
});

test("methodRanOnus: before the author, reads and writes of STATUS.md, acceptance/, evidence/ do not count, nor do subagent lines", (t) => {
  const { dir, base } = repo(t);
  plan(dir);
  fix(dir);
  evidence(dir);
  const lead = transcript(dir, "lead", [
    use("Bash", { command: "sed -n '1,5p' src/app.js && grep -n greet src/app.js | cat" }),
    use("Write", { file_path: join(dir, "STATUS.md"), content: "working\n" }),
    use("Write", { file_path: join(dir, "acceptance/greet/REQUEST.md"), content: "x" }),
    use("Bash", { command: "echo notes > evidence/notes.md 2>/dev/null" }),
    use("Edit", { file_path: join(dir, "src/app.js"), old_string: "hi", new_string: "hello" }, true),
    author("Agent"),
    use("Edit", { file_path: join(dir, "src/app.js"), old_string: "hi", new_string: "hello" }),
  ]);
  const worker = transcript(dir, "agent-w", [use("Bash", { command: "sed -i s/a/b/ src/app.js" }, true)]);
  assert.deepEqual(workBeforeAuthor([lead, worker], dir), []);
  const r = methodRanOnus(dir, base, { transcripts: [lead, worker] });
  assert.deepEqual([r.ran, r.planFirst], [true, true]);
});

test("bashEdits: the files a command edits in place; read-only commands edit none", () => {
  assert.deepEqual(bashEdits("sed -n 1,20p a.js && grep x b.js | cat c.js"), []);
  assert.deepEqual(bashEdits("sed -i.bak -e 's/a/b/' x.js y.js"), ["x.js", "y.js"]);
  assert.deepEqual(bashEdits("perl -pi -e 's/a/b/' f.pl"), ["f.pl"]);
  assert.deepEqual(bashEdits("echo hi > src/a.js 2>/dev/null; make 2>&1 | tee -a out.log"), ["src/a.js", "out.log"]);
  assert.deepEqual(bashEdits("npm test >/dev/null 2>&1 && git commit -m 'a > b'"), []);
});
