// The arms of the decisive bench: what each workspace and prompt holds.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ARMS, checkout, cleanup, NO_REVIEW } from "../lib/method.mjs";
import { run } from "../lib/proc.mjs";
import { prompt } from "../lib/prompt.mjs";
import { BENCH, prepare } from "../lib/workspace.mjs";

const REPO = join(BENCH, "..");

test("dry run of the four arms: only review-only gets the review line; none and onus prompts are unchanged", () => {
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--arms", "none,onus-noreview,review-only,onus", "--checkpoints", "t0", "--dry-run"]);
  assert.equal(r.code, 0, r.stderr);
  const blocks = r.stdout.split("\n== ").slice(1);
  assert.equal(blocks.length, 4);
  const byArm = Object.fromEntries(blocks.map((b) => [b.split(" ")[1].replace(/-0\..*$/, ""), b.split("--- prompt\n")[1].trim()]));
  const line = "have a separate agent with no context review the work";
  assert.deepEqual(Object.keys(byArm).filter((a) => byArm[a].includes(line)), ["review-only"]);
  const roles = { issue: "take-case", run: "docket", review: "cross-examine", plan: "brief" };
  assert.equal(byArm.none, prompt("t0", null));
  assert.equal(byArm.onus, prompt("t0", roles));
  assert.equal(byArm["onus-noreview"], prompt("t0", roles), "the switch is in the files, not the prompt");
  assert.equal(byArm["review-only"], prompt("t0", null, ARMS["review-only"].promptLines("cross-examine", true)));
});

test("review-only names the review skill the ref installed, not a fixed name", () => {
  // A method whose review skill has an older name.
  const method = checkout(REPO, "worktree");
  renameSync(join(method.dir, "skills/cross-examine"), join(method.dir, "skills/pr-review"));
  const ws = prepare("t0", method, "review-only");
  assert.deepEqual(readdirSync(join(ws.dir, ".claude/skills")), ["pr-review"]);
  assert.equal(ws.installed.roles.review, "pr-review");
  const [line] = ARMS["review-only"].promptLines(ws.installed.roles.review, true);
  assert.match(line, /with the `pr-review` skill/);
  assert.match(ARMS["review-only"].promptLines("cross-examine", false)[0], /^Before you finish, /);
  rmSync(ws.dir, { recursive: true, force: true });
  cleanup(method);
});

test("review-only holds the review skill and nothing else; onus-noreview has its review step switched off", () => {
  const method = checkout(REPO, "worktree");
  for (const cp of ["t0", "cp1"]) {
    const only = prepare(cp, method, "review-only");
    assert.deepEqual(readdirSync(join(only.dir, ".claude/skills")), ["cross-examine"]);
    for (const f of ["AGENTS.md", "CLAUDE.md", "docs"]) assert.ok(!existsSync(join(only.dir, f)), `${cp}: ${f}`);
    const off = prepare(cp, method, "onus-noreview");
    const agents = readFileSync(join(off.dir, "AGENTS.md"), "utf8");
    assert.equal(agents.split("\n").filter((l) => /review agent/i.test(l)).length, 1, agents);
    assert.ok(agents.includes(NO_REVIEW));
    assert.match(readFileSync(join(off.dir, "docs/development.md"), "utf8"), new RegExp(`^6\\. \\*\\*Review\\.\\*\\* ${NO_REVIEW}$`, "m"));
    const on = prepare(cp, method, "onus");
    assert.ok(!readFileSync(join(on.dir, "AGENTS.md"), "utf8").includes(NO_REVIEW));
    for (const w of [only, off, on]) rmSync(w.dir, { recursive: true, force: true });
  }
  cleanup(method);
});

test("a result of each new arm names its kind and its two switches", () => {
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const env = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}` };
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "onus-noreview,review-only", "--checkpoints", "t0", "--hidden", join(BENCH, "test/onus-test"), "--results", results, "--logs", logs], { env });
  assert.equal(r.code, 0, r.stderr + r.stdout);
  const got = run("find", [results, "-name", "*.json"]).stdout.trim().split("\n").map((f) => JSON.parse(readFileSync(f, "utf8")).method);
  const by = Object.fromEntries(got.map((m) => [m.arm, m]));
  assert.deepEqual([by["onus-noreview"].methodFiles, by["onus-noreview"].review, by["onus-noreview"].promptLines], [true, false, []]);
  assert.deepEqual([by["review-only"].methodFiles, by["review-only"].review], [false, true]);
  assert.equal(by["review-only"].promptLines.length, 1);
  for (const d of [results, logs]) rmSync(d, { recursive: true, force: true });
});

test("run.mjs: review-only on a checkpoint that is not a theme says \"Before you finish\" and names the installed skill", () => {
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--arms", "review-only", "--checkpoints", "cp1", "--dry-run"]);
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /^Before you finish, have a separate agent with no context review the work with the `cross-examine` skill\. Fix what it proves\.$/m);
});
