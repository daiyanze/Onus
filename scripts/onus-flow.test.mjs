// `onus lock --workflow`: a project's own workflow, made when no workflow fits (the fallback no-fit). Each rule here has its test.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { EXIT, lock, verify } from "./onus.mjs";
import { ci, lockRules, ownWorkflowFaults, planWorkflowFaults, workflowPath, workflowRules } from "./onus-more.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, "onus.mjs");
const TEMPLATE = readFileSync(join(HERE, "..", "skills", "onus", "workflows", "TEMPLATE.md"), "utf8");
const GOOD = TEMPLATE.replace("# Workflow: <name>", "# Workflow: sort");
const NO_FAIL = GOOD.replace(/## Proof[\s\S]*?## Steps/, "## Proof\n\nThe list is in order after the work.\n\n## Steps");
const FLOW = workflowPath("sort");

/** A project with the sprint `s1` (one check that fails now) and, with `text`, its own workflow `sort`. */
function fixture(text = GOOD) {
  const root = mkdtempSync(join(tmpdir(), "onus-flow-"));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const put = (file, body) => { mkdirSync(join(root, file, ".."), { recursive: true }); writeFileSync(join(root, file), body); };
  const commit = (message, ...paths) => { git("add", ...(paths.length ? paths : ["-A"])); git("commit", "-q", "-m", message); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  put("README.md", "a project\n");
  commit("base");
  put("acceptance/s1/REQUEST.md", "Sort the list.\n");
  put("acceptance/s1/1-sorted.sh", '# level: surface\ntest -e sorted.txt && echo "sorted.txt is there"\n');
  if (text) put(FLOW, text);
  const onus = (...args) => { const r = spawnSync("node", [CLI, ...args], { cwd: root, encoding: "utf8" }); return { code: r.status, text: `${r.stdout}${r.stderr}` }; };
  const saved = () => JSON.parse(readFileSync(join(root, "acceptance/s1/LOCK.json"), "utf8"));
  const work = () => { put("sorted.txt", "a\nb\n"); commit("work"); };
  return { root, git, put, commit, onus, saved, work, done: () => rmSync(root, { recursive: true, force: true }) };
}

test("lock --workflow writes the name in the lock; a lock with none has no such key", () => {
  const f = fixture();
  const r = f.onus("lock", "s1", "--no-tests", "--workflow", "sort");
  assert.equal(r.code, 0, r.text);
  assert.equal(f.saved().workflow, "sort");
  f.done();
  const g = fixture();
  lock(g.root, "s1");
  assert.equal("workflow" in g.saved(), false);
  g.done();
});

test("level: lock --workflow refuses a check with no level, after the rules of the workflow", () => {
  const f = fixture();
  f.put("acceptance/s1/1-sorted.sh", 'test -e sorted.txt && echo "sorted.txt is there"\n');
  const r = f.onus("lock", "s1", "--no-tests", "--workflow", "sort");
  assert.equal(r.code, 1);
  assert.match(r.text, /1-sorted\.sh is refused: it states no level/);
  assert.throws(() => f.saved());
  f.done();
});

test("lock --workflow is refused when the file is not there, a shipped name too", () => {
  const f = fixture(null);
  assert.throws(() => workflowRules(f.root, "sort"), /no \.onus\/workflows\/sort\.md/);
  assert.throws(() => workflowRules(f.root, "bugfix"), /no \.onus\/workflows\/bugfix\.md/);
  const r = f.onus("lock", "s1", "--no-tests", "--workflow", "sort");
  assert.equal(r.code, 1);
  assert.throws(() => f.saved());
  f.done();
});

test("lock --workflow is refused when onus workflow refuses the file", () => {
  const f = fixture(NO_FAIL);
  assert.throws(() => lockRules(f.root, "s1", { workflow: "sort" }), /onus workflow refuses \.onus\/workflows\/sort\.md:\nProof does not say when a check must fail/);
  assert.equal(f.onus("lock", "s1", "--no-tests", "--workflow", "sort").code, 1);
  f.done();
});

test("lock --workflow is refused for a copy of the template with nothing filled in", () => {
  assert.deepEqual(ownWorkflowFaults(GOOD), []);
  assert.match(ownWorkflowFaults(TEMPLATE).join("\n"), /still the template/);
  const f = fixture(TEMPLATE);
  assert.throws(() => workflowRules(f.root, "sort"), /still the template/);
  f.done();
});

test("lock --workflow is refused with --add, and for a name that is a path", () => {
  const f = fixture();
  assert.throws(() => workflowRules(f.root, "sort", "2-more.sh"), /for the first lock/);
  assert.throws(() => workflowRules(f.root, "../sort"), /no folder and no \.md/);
  assert.throws(() => workflowRules(f.root, "sort.md"), /no folder and no \.md/);
  f.done();
});

test("verify passes when the plan commit holds the checks and the workflow file; the evidence names the file", () => {
  const f = fixture();
  lock(f.root, "s1", { workflow: "sort" });
  f.commit("plan: s1", "acceptance", FLOW);
  f.work();
  const r = verify(f.root, "s1");
  assert.equal(r.result, "pass", JSON.stringify([r.failing, r.found]));
  assert.match(readFileSync(join(f.root, "evidence/s1.md"), "utf8"), /^Workflow: `\.onus\/workflows\/sort\.md`$/m);
  f.commit("evidence: s1");
  assert.equal(ci(f.root, { base: "main~2", say: () => {} }).result, "pass");
  f.done();
});

test("verify fails when the workflow file is not in the plan commit; ci gives the same", () => {
  const f = fixture();
  lock(f.root, "s1", { workflow: "sort" });
  f.commit("plan: s1", "acceptance");
  f.work(); // the work brings the file: late
  const r = verify(f.root, "s1");
  assert.equal(r.result, "fail");
  assert.deepEqual(r.failing, ["workflow sort: .onus/workflows/sort.md is not in the plan commit"]);
  assert.match(readFileSync(join(f.root, "evidence/s1.md"), "utf8"), /^Workflow: .*FAIL: workflow sort: .* is not in the plan commit$/m);
  const cli = f.onus("verify", "s1");
  assert.equal(cli.code, EXIT.fail);
  assert.match(cli.text, /^FAIL workflow sort: /m);
  f.commit("evidence: s1");
  assert.equal(ci(f.root, { base: "main~3", say: () => {} }).result, "fail");
  f.done();
});

test("verify fails when onus workflow refuses the file of the plan commit, mended later or not", () => {
  const f = fixture();
  lock(f.root, "s1", { workflow: "sort" });
  f.put(FLOW, NO_FAIL); // the file goes bad between the lock and the plan commit
  f.commit("plan: s1", "acceptance", FLOW);
  f.put(FLOW, GOOD);
  f.work();
  const plan = f.git("rev-parse", "HEAD~1").trim();
  assert.match(planWorkflowFaults(f.root, plan, "sort").join("\n"), /the file of the plan commit: Proof does not say when a check must fail/);
  assert.deepEqual(planWorkflowFaults(f.root, plan, undefined), []);
  assert.equal(verify(f.root, "s1").result, "fail");
  f.done();
});

test("a workflow name that changes in the lock after the plan commit is tamper", () => {
  for (const edit of [(l) => ({ ...l, workflow: "other" }), ({ workflow, ...rest }) => rest]) {
    const f = fixture();
    f.put(workflowPath("other"), GOOD.replace("sort", "other"));
    f.commit("the project has a second workflow");
    lock(f.root, "s1", { workflow: "sort" });
    f.commit("plan: s1", "acceptance", FLOW);
    f.work();
    assert.equal(verify(f.root, "s1").result, "pass");
    f.put("acceptance/s1/LOCK.json", `${JSON.stringify(edit(f.saved()), null, 2)}\n`);
    const r = verify(f.root, "s1");
    assert.equal(r.result, "tamper");
    assert.ok(r.found.includes("the lock changed after the plan commit"), r.found.join("; "));
    f.done();
  }
});

test("a plan commit holds a workflow file only when the lock names it", () => {
  const f = fixture();
  lock(f.root, "s1");
  f.commit("plan: s1", "acceptance", FLOW);
  f.work();
  const r = verify(f.root, "s1");
  assert.equal(r.result, "tamper");
  assert.ok(r.found.includes(`the plan commit holds work: ${FLOW}`), r.found.join("; "));
  f.done();
});
