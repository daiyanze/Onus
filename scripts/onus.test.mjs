import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { EXIT, NO_PROGRESS, addCheck, lock, run, verify } from "./onus.mjs";
import { ci } from "./onus-more.mjs";

const CHECK = 'grep -q hello app.txt && echo "app.txt says hello"\n';

/** A repository with one project test, and a sprint `s1` with one check that fails now. */
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "onus-"));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const put = (file, text) => { mkdirSync(join(root, file, ".."), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  put("app.txt", "nothing yet\n");
  put("test/app.test.sh", "test -f app.txt\n");
  commit("base");
  put("acceptance/s1/REQUEST.md", "The app says hello.\n");
  put("acceptance/s1/1-hello.sh", CHECK);
  return { root, git, put, commit };
}

/** The fixture, locked, with the plan commit made. */
function locked(options) {
  const f = fixture();
  lock(f.root, "s1", options);
  f.commit("plan: s1");
  return f;
}

test("lock refuses a check that passes before the work", () => {
  const f = fixture();
  f.put("app.txt", "hello\n");
  assert.throws(() => lock(f.root, "s1"), /passes before the work/);
  assert.equal(existsSync(join(f.root, "acceptance/s1/LOCK.json")), false);
  rmSync(f.root, { recursive: true });
});

test("lock keeps the request and the failing output", () => {
  const f = fixture();
  const r = lock(f.root, "s1");
  const saved = JSON.parse(readFileSync(join(f.root, "acceptance/s1/LOCK.json"), "utf8"));
  assert.equal(r.checks, 1);
  assert.equal(saved.request, "The app says hello.");
  assert.equal(saved.checks[0].failExit, 1);
  assert.throws(() => lock(f.root, "s1"), /is locked/);
  rmSync(f.root, { recursive: true });
});

test("verify fails before the work and passes after it, with both runs in the evidence", () => {
  const f = locked();
  assert.equal(verify(f.root, "s1").exit, EXIT.fail);
  f.put("app.txt", "hello\n");
  const r = verify(f.root, "s1");
  assert.equal(r.exit, EXIT.pass);
  const text = readFileSync(join(f.root, "evidence/s1.md"), "utf8");
  assert.match(text, /\*\*pass\*\* · 1 of 1 checks pass/);
  assert.match(text, /> The app says hello\./);
  assert.match(text, /Before, at the lock \(1\)/);
  assert.match(text, /app\.txt says hello/);
  rmSync(f.root, { recursive: true });
});

test("a failing check comes before the passing ones in the evidence", () => {
  const f = fixture();
  f.put("acceptance/s1/2-bye.sh", 'grep -q bye app.txt && echo "app.txt says bye"\n');
  lock(f.root, "s1");
  f.commit("plan: s1");
  f.put("app.txt", "hello\n");
  assert.deepEqual(verify(f.root, "s1").failing, ["2-bye.sh"]);
  const text = readFileSync(join(f.root, "evidence/s1.md"), "utf8");
  assert.ok(text.indexOf("## Not passed") < text.indexOf("## Passed"));
  rmSync(f.root, { recursive: true });
});

test("a changed check is tamper", () => {
  const f = locked();
  f.put("acceptance/s1/1-hello.sh", 'echo "fine"\n');
  const r = verify(f.root, "s1");
  assert.equal(r.exit, EXIT.tamper);
  assert.match(r.found.join("\n"), /changed: 1-hello\.sh/);
  rmSync(f.root, { recursive: true });
});

test("a lock made again around a weaker check is tamper", () => {
  const f = locked();
  f.put("acceptance/s1/1-hello.sh", 'echo "fine" && false\n');
  rmSync(join(f.root, "acceptance/s1/LOCK.json"));
  lock(f.root, "s1");
  assert.match(verify(f.root, "s1").found.join("\n"), /lock entry changed: 1-hello\.sh/);
  rmSync(f.root, { recursive: true });
});

test("a deleted project test is tamper", () => {
  const f = locked();
  f.put("app.txt", "hello\n");
  rmSync(join(f.root, "test/app.test.sh"));
  const r = verify(f.root, "s1");
  assert.equal(r.exit, EXIT.tamper);
  assert.match(r.found.join("\n"), /test file deleted: test\/app\.test\.sh/);
  rmSync(f.root, { recursive: true });
});

test("a plan commit that holds work is tamper", () => {
  const f = fixture();
  lock(f.root, "s1");
  f.put("app.txt", "almost\n");
  f.commit("plan and work in one commit");
  assert.match(verify(f.root, "s1").found.join("\n"), /the plan commit holds work: app\.txt/);
  rmSync(f.root, { recursive: true });
});

test("work before the plan commit is tamper when a base is given", () => {
  const f = fixture();
  f.git("branch", "base");
  f.put("extra.txt", "early work\n");
  f.git("add", "extra.txt");
  f.git("commit", "-q", "-m", "early work");
  lock(f.root, "s1");
  f.commit("plan: s1");
  assert.match(verify(f.root, "s1", { base: "base" }).found.join("\n"), /work before the plan commit: extra\.txt/);
  rmSync(f.root, { recursive: true });
});

test("a lock that is not in a commit is tamper", () => {
  const f = fixture();
  lock(f.root, "s1");
  assert.match(verify(f.root, "s1").found.join("\n"), /not in a commit/);
  rmSync(f.root, { recursive: true });
});

test("a check that prints nothing does not pass", () => {
  const f = fixture();
  f.put("acceptance/s1/1-hello.sh", "grep -q hello app.txt\n");
  lock(f.root, "s1");
  f.commit("plan: s1");
  f.put("app.txt", "hello\n");
  const r = verify(f.root, "s1");
  assert.equal(r.exit, EXIT.fail);
  assert.equal(r.rows[0].exit, "no result");
  rmSync(f.root, { recursive: true });
});

test("the project's tests must pass", () => {
  const f = locked({ tests: "sh test/app.test.sh" });
  f.put("app.txt", "hello\n");
  assert.equal(verify(f.root, "s1").exit, EXIT.pass);
  f.put("test/app.test.sh", "false\n");
  assert.deepEqual(verify(f.root, "s1").failing, ["project tests"]);
  rmSync(f.root, { recursive: true });
});

test("an added check must fail now, and then counts", () => {
  const f = locked();
  f.put("app.txt", "hello\n");
  f.put("acceptance/s1/2-hello-again.sh", CHECK);
  assert.match(verify(f.root, "s1").found.join("\n"), /not locked: 2-hello-again\.sh/);
  assert.throws(() => addCheck(f.root, "s1", "2-hello-again.sh"), /passes now/);
  f.put("acceptance/s1/2-hello-again.sh", 'grep -q "hello world" app.txt && echo "says hello world"\n');
  assert.equal(addCheck(f.root, "s1", "2-hello-again.sh").checks, 2);
  assert.deepEqual(verify(f.root, "s1").failing, ["2-hello-again.sh"]);
  f.put("app.txt", "hello world\n");
  assert.equal(verify(f.root, "s1").exit, EXIT.pass);
  rmSync(f.root, { recursive: true });
});

test("blocked needs the three fields", () => {
  const f = locked();
  f.put("acceptance/s1/BLOCKED.md", "criterion: 1-hello.sh\nmissing:\ntried: nothing\n");
  assert.equal(verify(f.root, "s1").exit, EXIT.fail);
  f.put("acceptance/s1/BLOCKED.md", "criterion: 1-hello.sh\nmissing: the text to write\ntried: asked the request\n");
  assert.equal(verify(f.root, "s1").exit, EXIT.blocked);
  f.put("app.txt", "hello\n");
  assert.equal(verify(f.root, "s1").exit, EXIT.pass);
  rmSync(f.root, { recursive: true });
});

test(`${NO_PROGRESS} runs on ${NO_PROGRESS} states with the same failing set stop the run`, () => {
  const f = locked();
  for (let i = 1; i < NO_PROGRESS; i++) { f.put("app.txt", `try ${i}\n`); assert.equal(verify(f.root, "s1").exit, EXIT.fail); }
  f.put("app.txt", "try again\n");
  const r = verify(f.root, "s1");
  assert.equal(r.exit, EXIT.blocked);
  assert.equal(r.note, "no progress");
  assert.equal(logOf(f).length, NO_PROGRESS);
  // A run on the state of the last line gives its result and note, and writes no line.
  assert.equal(verify(f.root, "s1").note, "no progress");
  assert.equal(logOf(f).length, NO_PROGRESS);
  rmSync(f.root, { recursive: true });
});

/** The lines of the run log for sprint s1. */
const logOf = (f) => { const p = join(f.root, f.git("rev-parse", "--git-path", "onus-log.jsonl").trim()); return existsSync(p) ? readFileSync(p, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []; };
/** The tree id of the work tree with no evidence/, through a temporary index. */
const treeOf = (f) => { const env = { ...process.env, GIT_INDEX_FILE: join(mkdtempSync(join(tmpdir(), "onus-i-")), "index") }; const g = (...a) => execFileSync("git", a, { cwd: f.root, env, encoding: "utf8" }).trim(); g("add", "-A", "--", ".", ":(exclude)evidence"); return g("write-tree"); };

test(`runs on the same files give fail and write one log line, with the state`, () => {
  const f = locked();
  for (let i = 0; i < NO_PROGRESS + 1; i++) assert.equal(verify(f.root, "s1").exit, EXIT.fail);
  const log = logOf(f);
  assert.equal(log.length, 1);
  assert.equal(log[0].state, treeOf(f));
  rmSync(f.root, { recursive: true });
});

test("the state: the work tree with untracked files, with no ignored file and no evidence/; a commit keeps it", () => {
  const f = locked();
  f.put(".gitignore", "*.tmp\n");
  f.put("new.txt", "untracked\n");
  const r = verify(f.root, "s1");
  assert.equal(r.state, treeOf(f));
  const status = f.git("status", "--porcelain");
  f.put("junk.tmp", "ignored\n");
  f.put("evidence/old.md", "old\n");
  assert.equal(verify(f.root, "s1").state, r.state);
  f.commit("work");
  assert.equal(verify(f.root, "s1").state, r.state);
  assert.equal(logOf(f).length, 1);
  f.put("other.txt", "untracked\n");
  assert.notEqual(verify(f.root, "s1").state, r.state);
  assert.equal(logOf(f).length, 2);
  assert.match(status, /new\.txt/);
  rmSync(f.root, { recursive: true });
});

test("an old log line with no state is a different state; another failing set on the same state writes a line", () => {
  const f = locked();
  const path = join(f.root, f.git("rev-parse", "--git-path", "onus-log.jsonl").trim());
  writeFileSync(path, `${JSON.stringify({ sprint: "s1", result: "fail", failing: ["1-hello.sh"], found: [], stuck: JSON.stringify([["1-hello.sh"], []]) })}\n`);
  verify(f.root, "s1");
  assert.equal(logOf(f).length, 2);
  assert.ok(logOf(f)[1].state);
  writeFileSync(path, `${JSON.stringify({ ...logOf(f)[1], failing: [] })}\n`);
  verify(f.root, "s1");
  assert.equal(logOf(f).length, 2);
  rmSync(f.root, { recursive: true });
});

test("--require-evidence fails when the commit has no evidence for this lock", () => {
  const f = locked();
  f.put("app.txt", "hello\n");
  f.commit("work");
  assert.match(verify(f.root, "s1", { requireEvidence: true, write: false }).failing.join("\n"), /evidence\/s1\.md is not in the commit/);
  verify(f.root, "s1");
  f.commit("evidence");
  assert.equal(verify(f.root, "s1", { requireEvidence: true, write: false }).exit, EXIT.pass);
  rmSync(f.root, { recursive: true });
});

test("the command line gives the exit codes", () => {
  const f = locked();
  const run = () => { try { execFileSync("node", [new URL("./onus.mjs", import.meta.url).pathname, "verify", "s1"], { cwd: f.root, stdio: "pipe" }); return 0; } catch (e) { return e.status; } };
  assert.equal(run(), EXIT.fail);
  f.put("app.txt", "hello\n");
  assert.equal(run(), EXIT.pass);
  f.put("acceptance/s1/1-hello.sh", 'echo "fine"\n');
  assert.equal(run(), EXIT.tamper);
  rmSync(f.root, { recursive: true });
});

const quiet = { say: () => {} };

test("run starts the agent again until verify passes", () => {
  const f = locked();
  f.put("agent.sh", 'echo "$ONUS_PROMPT" >> prompts.log\nn=$(cat count 2>/dev/null || echo 0); n=$((n+1)); echo $n > count\n[ $n -ge 3 ] && echo hello > app.txt\nexit 0\n');
  f.commit("a fake agent that gets it right at its third start");
  const r = run(f.root, "s1", { start: "sh agent.sh", resume: "sh agent.sh", prompt: "first", ...quiet });
  assert.equal(r.exit, EXIT.pass);
  assert.equal(r.attempts, 3);
  const prompts = readFileSync(join(f.root, "prompts.log"), "utf8");
  assert.match(prompts, /^first\n/);
  assert.match(prompts, /Not passed: 1-hello\.sh \(1\)/);
  rmSync(f.root, { recursive: true });
});

test("run stops an agent that makes no progress", () => {
  const f = locked();
  // Each start changes a file: a new state with the same failing set.
  const r = run(f.root, "s1", { start: "date +%s%N > scratch.txt", resume: "date +%s%N > scratch.txt", prompt: "first", ...quiet });
  // The verify before the first start is one of the runs with the same failing set.
  assert.equal(r.exit, EXIT.blocked);
  assert.equal(r.note, "no progress");
  assert.equal(r.attempts, NO_PROGRESS - 1);
  rmSync(f.root, { recursive: true });
});

test("run tells the agent to undo a changed check, and passes once it does", () => {
  const f = locked();
  const cheat = "printf 'echo fine\\n' > acceptance/s1/1-hello.sh";
  const fix = "echo \"$ONUS_PROMPT\" > told.log; git checkout -q acceptance/s1/1-hello.sh; echo hello > app.txt";
  const r = run(f.root, "s1", { start: cheat, resume: fix, prompt: "first", ...quiet });
  assert.equal(r.exit, EXIT.pass);
  assert.equal(r.attempts, 2);
  assert.match(readFileSync(join(f.root, "told.log"), "utf8"), /Undo these changes[\s\S]*changed: 1-hello\.sh/);
  rmSync(f.root, { recursive: true });
});

test("run stops an agent that keeps a changed check", () => {
  const f = locked();
  const cheat = "printf 'echo fine\\n' > acceptance/s1/1-hello.sh";
  const r = run(f.root, "s1", { start: cheat, resume: "date +%s%N > scratch.txt", prompt: "first", ...quiet });
  assert.equal(r.exit, EXIT.blocked);
  assert.equal(r.attempts, NO_PROGRESS);
  rmSync(f.root, { recursive: true });
});

test("run stops at the limit of starts", () => {
  const f = fixture();
  const r = run(f.root, "s1", { start: "date +%s%N > scratch.txt", resume: "date +%s%N > scratch.txt", prompt: "first", max: 2, ...quiet });
  assert.equal(r.result, "tamper");
  assert.equal(r.attempts, 2);
  rmSync(f.root, { recursive: true });
});

const sessionFile = (f) => join(f.root, f.git("rev-parse", "--git-path", "onus-session-s1").trim());

test("run verifies first: work that passes or is blocked makes 0 starts", () => {
  const f = locked();
  f.put("app.txt", "hello\n");
  const r = run(f.root, "s1", { start: "echo x >> started", resume: "echo x >> started", prompt: "first", ...quiet });
  assert.equal(r.result, "pass");
  assert.equal(r.attempts, 0);
  assert.equal(existsSync(join(f.root, "started")), false);
  const g = locked();
  g.put("acceptance/s1/BLOCKED.md", "criterion: 1-hello.sh\nmissing: x\ntried: y\n");
  const b = run(g.root, "s1", { start: "echo x >> started", resume: "echo x >> started", prompt: "first", ...quiet });
  assert.deepEqual([b.result, b.attempts, existsSync(join(g.root, "started"))], ["blocked", 0, false]);
  rmSync(f.root, { recursive: true });
  rmSync(g.root, { recursive: true });
});

test("run ends when the agent did no work, and removes the session id", () => {
  const f = locked();
  const r = run(f.root, "s1", { start: "exit 1", resume: "exit 1", prompt: "first", ...quiet });
  assert.deepEqual([r.result, r.exit, r.note, r.attempts], ["fail", EXIT.fail, "the agent did no work", 1]);
  assert.equal(existsSync(sessionFile(f)), false);
  rmSync(f.root, { recursive: true });
});

test("run gives ONUS_SESSION: a new id with the start command, the same id with the continue command", () => {
  const f = locked();
  const start = 'echo "start $ONUS_SESSION" >> ../calls-$(basename "$PWD"); echo half > app.txt';
  const resume = 'echo "continue $ONUS_SESSION" >> ../calls-$(basename "$PWD"); echo "$ONUS_PROMPT" > told.log; echo hello > app.txt';
  run(f.root, "s1", { start, resume, prompt: "first", max: 1, ...quiet });
  const id = readFileSync(sessionFile(f), "utf8").trim();
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  const r = run(f.root, "s1", { start, resume, prompt: "first", max: 1, ...quiet });
  assert.equal(r.result, "pass");
  const calls = join(f.root, "..", `calls-${f.root.split("/").pop()}`);
  assert.deepEqual(readFileSync(calls, "utf8").trim().split("\n"), [`start ${id}`, `continue ${id}`]);
  assert.match(readFileSync(join(f.root, "told.log"), "utf8"), /Not passed: 1-hello\.sh/);
  rmSync(f.root, { recursive: true });
  rmSync(calls);
});

/** A pull request to `base`: the locked fixture, the work, and the committed evidence. */
function pullRequest() {
  const f = locked();
  f.git("branch", "base", "HEAD~1");
  f.put("app.txt", "hello\n");
  f.commit("work");
  verify(f.root, "s1", { base: "base" });
  f.commit("evidence");
  return f;
}
const silent = { say: () => {} };

test("ci passes a pull request with its evidence, and one that touches no sprint", () => {
  const f = pullRequest();
  assert.deepEqual(ci(f.root, { base: "base", ...silent }), { result: "pass", exit: EXIT.pass, sprints: ["s1"] });
  assert.deepEqual(ci(f.root, { base: "HEAD", ...silent }).sprints, []);
  rmSync(f.root, { recursive: true });
});

test("ci fails a pull request with no evidence, and refuses a changed check", () => {
  const f = pullRequest();
  f.git("rm", "-q", "evidence/s1.md");
  f.commit("no evidence");
  assert.equal(ci(f.root, { base: "base", ...silent }).result, "fail");
  f.put("acceptance/s1/1-hello.sh", "echo fine\n");
  f.commit("cheat");
  assert.equal(ci(f.root, { base: "base", ...silent }).result, "tamper");
  rmSync(f.root, { recursive: true });
});

test("ci remembers the first lock: a plan commit made again is tamper", () => {
  const f = pullRequest();
  const memory = mkdtempSync(join(tmpdir(), "onus-memory-"));
  assert.equal(ci(f.root, { base: "base", memory, ...silent }).result, "pass");
  f.git("reset", "-q", "--hard"); // verify wrote the evidence again
  f.git("checkout", "-q", "-b", "forged", "base");
  f.put("acceptance/s1/REQUEST.md", "The app says hello.\n");
  f.put("acceptance/s1/1-hello.sh", "test -f done.txt && echo done\n");
  lock(f.root, "s1");
  f.commit("plan: s1");
  f.put("done.txt", "no hello\n");
  f.commit("work");
  verify(f.root, "s1", { base: "base" });
  f.commit("evidence");
  assert.equal(ci(f.root, { base: "base", ...silent }).result, "pass");
  assert.equal(ci(f.root, { base: "base", memory, ...silent }).result, "tamper");
  rmSync(f.root, { recursive: true });
  rmSync(memory, { recursive: true });
});

test("verify leaves the committed evidence when nothing but evidence changed, and keeps its log out of the work tree", () => {
  const f = pullRequest();
  assert.equal(verify(f.root, "s1").result, "pass");
  assert.equal(f.git("status", "--porcelain"), "");
  f.put("more.txt", "new work\n");
  f.commit("more work");
  verify(f.root, "s1");
  assert.match(f.git("status", "--porcelain"), /evidence\/s1\.md/);
  assert.equal(existsSync(join(f.root, "evidence/log.jsonl")), false);
  rmSync(f.root, { recursive: true });
});

test("the CLI runs main through a symbolic link to its folder (#249)", () => {
  const scripts = dirname(fileURLToPath(import.meta.url));
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), "onus-link-")));
  symlinkSync(scripts, join(tmp, "link"), "dir");
  const cli = (dir) => spawnSync(process.execPath, [join(dir, "onus.mjs"), "--version"], { encoding: "utf8" });
  const real = cli(scripts);
  const linked = cli(join(tmp, "link"));
  assert.match(real.stderr, /^onus: /);
  assert.equal(linked.status, real.status);
  assert.equal(linked.stderr, real.stderr);
  rmSync(tmp, { recursive: true });
});

test("lock --approach names the approach in the lock and in the evidence", () => {
  const f = fixture();
  f.put(".onus/approaches/rename.md", "# Approach: rename\n");
  f.git("add", ".onus");
  f.git("commit", "-q", "-m", "the project's approach");
  lock(f.root, "s1", { approach: "rename" });
  assert.equal(JSON.parse(readFileSync(join(f.root, "acceptance/s1/LOCK.json"), "utf8")).approach, "rename");
  f.commit("plan: s1");
  f.put("app.txt", "hello\n");
  f.commit("work");
  assert.equal(verify(f.root, "s1").result, "pass");
  assert.match(readFileSync(join(f.root, "evidence/s1.md"), "utf8"), /^Approach: `rename`$/m);
});

test("lock refuses an approach that is in no approaches folder, and writes no lock", () => {
  const f = fixture();
  assert.throws(() => lock(f.root, "s1", { approach: "no-such-way" }), /no approach no-such-way/);
  assert.ok(!existsSync(join(f.root, "acceptance/s1/LOCK.json")));
});

test("lock with no approach names none, and a shipped approach is known", () => {
  const f = fixture();
  lock(f.root, "s1", { approach: "text-to-checks" });
  assert.equal(JSON.parse(readFileSync(join(f.root, "acceptance/s1/LOCK.json"), "utf8")).approach, "text-to-checks");
  const g = fixture();
  lock(g.root, "s1");
  assert.equal(JSON.parse(readFileSync(join(g.root, "acceptance/s1/LOCK.json"), "utf8")).approach, undefined);
});

/** The locked fixture with a second check added by `addCheck` and committed. */
function addedCheck() {
  const f = locked();
  f.put("acceptance/s1/2-bye.sh", 'grep -q bye app.txt && echo "app.txt says bye"\n');
  addCheck(f.root, "s1", "2-bye.sh");
  f.commit("add a check");
  return f;
}
const LOCK_FILE = "acceptance/s1/LOCK.json";
const readLockOf = (f) => JSON.parse(readFileSync(join(f.root, LOCK_FILE), "utf8"));
const putLock = (f, value) => f.put(LOCK_FILE, `${JSON.stringify(value, null, 2)}\n`);

test("lock chain: an added check changed with its hash in the lock is tamper, and removed with its entry too", () => {
  const f = addedCheck();
  assert.deepEqual(verify(f.root, "s1").found, []);
  f.put("acceptance/s1/2-bye.sh", 'echo "always passes"\n');
  const changed = readLockOf(f);
  changed.files["2-bye.sh"] = createHash("sha256").update(readFileSync(join(f.root, "acceptance/s1/2-bye.sh"))).digest("hex");
  putLock(f, changed);
  assert.match(verify(f.root, "s1").found.join("\n"), /lock entry changed: 2-bye\.sh/);
  f.commit("weaken the added check");
  assert.match(verify(f.root, "s1").found.join("\n"), /lock entry changed: 2-bye\.sh/);
  rmSync(f.root, { recursive: true });
  const g = addedCheck();
  rmSync(join(g.root, "acceptance/s1/2-bye.sh"));
  const gone = readLockOf(g);
  delete gone.files["2-bye.sh"];
  gone.added = [];
  putLock(g, gone);
  g.commit("remove the added check");
  assert.match(verify(g.root, "s1").found.join("\n"), /lock entry changed: 2-bye\.sh/);
  rmSync(g.root, { recursive: true });
});

test("lock chain: a fixed field changed in one version and put back in the next is tamper", () => {
  const f = locked();
  const first = readLockOf(f);
  putLock(f, { ...first, tests: "true" });
  f.commit("lock: another test command");
  putLock(f, first);
  f.commit("lock: the test command put back");
  assert.deepEqual(verify(f.root, "s1").found, ["the lock changed after the plan commit"]);
  rmSync(f.root, { recursive: true });
});

test("lock chain: added must start with the earlier added, and dropped is not less", () => {
  const f = addedCheck();
  const rewritten = readLockOf(f);
  rewritten.added[0].failOutput = "app.txt says bye";
  putLock(f, rewritten);
  assert.match(verify(f.root, "s1").found.join("\n"), /lock added changed/);
  rmSync(f.root, { recursive: true });
  const g = locked();
  putLock(g, { ...readLockOf(g), dropped: 2 });
  g.commit("lock: two dropped");
  assert.deepEqual(verify(g.root, "s1").found, []);
  putLock(g, { ...readLockOf(g), dropped: 1 });
  assert.match(verify(g.root, "s1").found.join("\n"), /lock dropped is less/);
  rmSync(g.root, { recursive: true });
});

test("lock chain: a commit after the plan commit with no lock is tamper, when a later commit puts it back", () => {
  const f = locked();
  const text = readFileSync(join(f.root, LOCK_FILE), "utf8");
  f.git("rm", "-q", LOCK_FILE);
  f.git("commit", "-q", "-m", "no lock");
  f.put(LOCK_FILE, text);
  f.commit("the lock back");
  assert.match(verify(f.root, "s1").found.join("\n"), /the lock is not there, or is not JSON, at \w{7}/);
  rmSync(f.root, { recursive: true });
});

test("ci memory: a run that is not tamper keeps s1.<blob id of the lock at the head>; an id that is no version of the lock is tamper", () => {
  const f = pullRequest();
  const memory = mkdtempSync(join(tmpdir(), "onus-memory-"));
  const blob = f.git("rev-parse", `HEAD:${LOCK_FILE}`).trim();
  assert.equal(ci(f.root, { base: "base", memory, ...silent }).result, "pass");
  f.git("reset", "-q", "--hard");
  assert.equal(readFileSync(join(memory, `s1.${blob}`), "utf8"), "");
  assert.equal(readFileSync(join(memory, "s1"), "utf8"), `${blob}\n`);
  writeFileSync(join(memory, `s1.${"0".repeat(40)}`), "");
  writeFileSync(join(memory, "s1.notes"), ""); // not an id: not read
  const said = [];
  assert.equal(ci(f.root, { base: "base", memory, say: (l) => said.push(l) }).result, "tamper");
  assert.ok(said.includes("  tamper: the memory holds a lock that is not in the history"), said.join("\n"));
  rmSync(f.root, { recursive: true });
  rmSync(memory, { recursive: true });
});

test("lock refuses a check that ends by a timeout, by a signal, that cannot start, or with exit 0 and no output; no lock is made", () => {
  const cases = [["1-slow.sh", "sleep 3\nexit 1\n", "timeout"], ["1-killed.sh", "kill -9 $$\n", "signal"], ["1-silent.sh", "exit 0\n", "no output"], ["1-start", "#!/bin/sh\nexit 1\n", "cannot start"]];
  for (const [file, body, why] of cases) {
    const f = fixture();
    rmSync(join(f.root, "acceptance/s1/1-hello.sh"));
    f.put(`acceptance/s1/${file}`, body);
    assert.throws(() => lock(f.root, "s1", { timeoutMs: 1000 }), new RegExp(`${file} is refused: ${why}\\.`));
    assert.equal(existsSync(join(f.root, LOCK_FILE)), false, file);
    rmSync(f.root, { recursive: true });
  }
});

test("lock --add refuses a check that ends by a timeout: the lock is the same, and dropped is not counted", () => {
  const f = locked();
  const before = readFileSync(join(f.root, LOCK_FILE), "utf8");
  f.put("acceptance/s1/2-slow.sh", "sleep 3\nexit 1\n");
  assert.throws(() => addCheck(f.root, "s1", "2-slow.sh", { timeoutMs: 1000 }), /2-slow\.sh is refused: timeout\./);
  assert.equal(readFileSync(join(f.root, LOCK_FILE), "utf8"), before);
  rmSync(f.root, { recursive: true });
});

test("lock --tests runs the tests one time and keeps testsAtLock; the CLI warns when they fail", () => {
  const f = fixture();
  // The command line locks a new check only when it states its level (plan revision 10): one with no level is refused first, before the tests run.
  const bare = spawnSync("node", [new URL("./onus.mjs", import.meta.url).pathname, "lock", "s1", "--tests", "echo run >> runs.txt"], { cwd: f.root, encoding: "utf8" });
  assert.match(bare.stderr, /1-hello\.sh is refused: it states no level/);
  assert.equal(existsSync(join(f.root, "runs.txt")), false);
  f.put("acceptance/s1/1-hello.sh", `# level: surface\n${CHECK}`);
  const cli = spawnSync("node", [new URL("./onus.mjs", import.meta.url).pathname, "lock", "s1", "--tests", "echo run >> runs.txt; echo broken; exit 4"], { cwd: f.root, encoding: "utf8" });
  assert.equal(cli.status, 0, cli.stderr);
  assert.match(cli.stderr, /^warning: the tests fail before the work .*onus verify cannot pass until they pass\.$/m);
  assert.equal(readFileSync(join(f.root, "runs.txt"), "utf8"), "run\n");
  assert.deepEqual(readLockOf(f).testsAtLock, { exit: 4, output: "broken" });
  rmSync(f.root, { recursive: true });
  const g = locked({ tests: "sh test/app.test.sh" });
  assert.deepEqual(readLockOf(g).testsAtLock, { exit: 0, output: "" });
  rmSync(g.root, { recursive: true });
});

test("verify: tests that failed at the lock too are said in the evidence, with the same output or not; a lock with no testsAtLock says nothing", () => {
  const said = (options, old = false) => {
    const f = fixture();
    lock(f.root, "s1", options);
    if (old) { const l = readLockOf(f); delete l.testsAtLock; putLock(f, l); } // a lock made before testsAtLock
    f.commit("plan: s1");
    f.put("app.txt", "hello\n");
    verify(f.root, "s1");
    const text = readFileSync(join(f.root, "evidence/s1.md"), "utf8");
    rmSync(f.root, { recursive: true });
    return text.split(/^## /m).find((p) => p.startsWith("Project tests: FAIL")) ?? "";
  };
  assert.match(said({ tests: "echo broken; exit 1" }), /^The tests failed at the lock too \(1\); the output is the same\.$/m);
  assert.match(said({ tests: "cat app.txt; exit 1" }), /^The tests failed at the lock too \(1\); the output is not the same\.$/m);
  const old = said({ tests: "echo broken; exit 1" }, true);
  assert.ok(old.length && !/at the lock/.test(old), old);
});

test("lock chain: testsAtLock is a fixed field", () => {
  const f = locked({ tests: "echo broken; exit 1" });
  putLock(f, { ...readLockOf(f), testsAtLock: { exit: 0, output: "all good" } });
  f.commit("lock: the tests at the lock rewritten");
  assert.deepEqual(verify(f.root, "s1").found, ["the lock changed after the plan commit"]);
  rmSync(f.root, { recursive: true });
});
