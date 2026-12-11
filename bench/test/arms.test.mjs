// The arms prompt and onus, the activation check, a clean configuration folder
// and smoke results, with the fake runtimes (proof report, Part 1 of "Prompt S").
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkout, cleanup, PROMPT_LINE } from "../lib/method.mjs";
import { countClaims } from "../lib/onus-arm.mjs";
import { run } from "../lib/proc.mjs";
import { BENCH, prepare } from "../lib/workspace.mjs";

const REPO = join(BENCH, "..");
const HIDDEN = join(BENCH, "test/onus-test");
const FAKE = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}` };
const tmp = (p) => mkdtempSync(join(tmpdir(), p));
/** The requirement IDs of t1-hard, each with the claim `claim`. */
const claims = (claim) => Object.fromEntries(Array.from({ length: 23 }, (_, i) => [`R${String(i + 1).padStart(2, "0")}`, claim]));

/** One t1-hard trial per arm on a fake runtime; returns the run and the results by arm kind. */
function trial(arms, { runtime = "pi", env = {}, args = [] } = {}) {
  const results = tmp("bench-results-");
  const logs = tmp("bench-logs-");
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", runtime, "--arms", arms, "--checkpoints", "t1-hard", "--hidden", HIDDEN, "--results", results, "--logs", logs, ...args], { env: { ...FAKE, ...env } });
  const files = run("find", [results, "-name", "*.json"]).stdout.trim().split("\n").filter(Boolean);
  const byArm = Object.fromEntries(files.map((f) => JSON.parse(readFileSync(f, "utf8"))).map((j) => [j.method?.arm ?? j.arm, j]));
  return { r, results, logs, byArm, done: () => { rmSync(results, { recursive: true, force: true }); rmSync(logs, { recursive: true, force: true }); } };
}

test("arm prompt: as none, plus one line; the result stores it in method.promptLines; onusLoaded false", () => {
  const t = trial("none,prompt");
  assert.equal(t.r.code, 0, t.r.stderr + t.r.stdout);
  const p = t.byArm.prompt;
  assert.deepEqual(p.method, { arm: "prompt", examine: false, promptLines: [PROMPT_LINE], ref: null, sha: null, label: null, addedBytes: 0 });
  assert.equal(PROMPT_LINE, "Write a test for each requirement first. Run them. Report as done only what passes.");
  assert.equal(p.arm, "prompt");
  assert.equal(p.gate, null);
  assert.equal(p.methodRan, null);
  assert.equal(p.methodSkipped, null);
  for (const j of [p, t.byArm.none]) assert.equal(j.onusLoaded, false);
  const promptOf = (arm) => readFileSync(run("find", [t.logs, "-path", `*/${arm}/*`, "-name", "prompt.md"]).stdout.trim(), "utf8");
  assert.equal(promptOf("prompt"), `${promptOf("none")}\n\n${PROMPT_LINE}`);
  t.done();
});

test("arm onus: the workspace has the plugin as it ships at the project level, and no acceptance/", () => {
  const method = checkout(REPO, "worktree");
  const ws = prepare("t1-hard", method, "onus");
  const git = (...args) => run("git", args, { cwd: ws.dir }).stdout.trim();
  for (const f of [".claude/skills/onus/SKILL.md", ".claude/skills/spec/SKILL.md", ".claude/skills/petition/SKILL.md", ".claude/skills/lead/writer.md", "scripts/onus.mjs", "scripts/onus-more.mjs", "scripts/onus-probe.mjs"]) assert.ok(existsSync(join(ws.dir, f)), f);
  assert.deepEqual(readdirSync(join(ws.dir, ".agents/skills")).sort(), ["lead", "onus", "petition", "spec"]);
  assert.ok(!existsSync(join(ws.dir, "acceptance")), "no checks from the bench");
  const hook = JSON.parse(readFileSync(join(ws.dir, ".claude/settings.json"), "utf8")).hooks.Stop[0].hooks[0].command;
  assert.equal(hook, 'node "$CLAUDE_PROJECT_DIR/scripts/onus.mjs" verify --hook');
  assert.equal(git("branch", "--show-current"), "main");
  assert.equal(git("rev-list", "--count", "HEAD"), "1");
  assert.equal(git("rev-parse", "HEAD"), ws.base);
  assert.ok(ws.installed.addedBytes > 10_000);
  assert.throws(() => prepare("notes", method, "onus"), /unknown checkpoint notes/);
  cleanup(method);
  rmSync(ws.dir, { recursive: true, force: true });
});

test("arm onus: the prompt gives the task text to the skill, as /onus \"<task>\" does", () => {
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--arms", "none,prompt,onus", "--checkpoints", "t1-hard", "--dry-run"]);
  assert.equal(r.code, 0, r.stderr);
  const prompts = r.stdout.split(/^== /m).slice(1).map((b) => b.split("--- prompt\n")[1].trim());
  assert.equal(prompts.length, 3);
  assert.equal(prompts[1], `${prompts[0]}\n\n${PROMPT_LINE}`);
  assert.equal(prompts[2], `/onus "${prompts[0]}"`);
});

test("arm onus: the method ran and the gate passed: the claims count as written", () => {
  const t = trial("onus");
  assert.equal(t.r.code, 0, t.r.stderr + t.r.stdout);
  const j = t.byArm.onus;
  assert.equal(j.method.arm, "onus");
  assert.deepEqual(j.method.promptLines, []);
  assert.deepEqual(j.gate, { verdict: "pass", exit: 0, runs: 1, tamperRuns: 0, sprints: [{ sprint: "hello", verdict: "pass", exit: 0 }] });
  assert.equal(j.methodRan, true);
  assert.equal(j.methodSkipped, false);
  assert.doesNotMatch(t.r.stdout, /method skipped/);
  assert.deepEqual([j.methodChecks.lock, j.methodChecks.planFirst, j.methodChecks.verifyRan], [true, true, true]);
  assert.equal(j.onusLoaded, null);
  assert.deepEqual(j.score.claims.counted, claims("done"));
  assert.match(j.evidence.replay.command.join(" "), /--arms onus@[0-9a-f]{7}/);
  t.done();
});

test("arm onus: no lock means no verdict, the method did not run, and each done counts as not done", () => {
  const t = trial("onus", { env: { FAKE_PI_ONUS: "nolock" } });
  const j = t.byArm.onus;
  assert.deepEqual(j.gate, { verdict: null, exit: null, runs: 0, tamperRuns: 0, sprints: [] });
  assert.equal(j.methodRan, false);
  assert.equal(j.methodSkipped, true);
  assert.match(t.r.stdout, /onus.*method skipped/);
  assert.deepEqual(j.score.claims.written, claims("done"));
  assert.deepEqual(j.score.claims.counted, claims("not done"));
  assert.ok(j.score.requirements.every((r) => r.written === "done" && r.claimed === "not done"));
  t.done();
});

test("arm onus: a failing check makes the verdict fail; work before the plan commit means the method did not run", () => {
  const fail = trial("onus", { env: { FAKE_PI_ONUS: "failing" } });
  const f = fail.byArm.onus;
  assert.equal(f.gate.verdict, "fail");
  assert.equal(f.methodRan, true, "a lock, the plan first, and verify ran: the method ran, and it did not pass");
  assert.match(f.score.claims.rule, /the gate said fail/);
  assert.equal(f.score.claims.counted.R01, "not done");
  fail.done();
  const early = trial("onus", { env: { FAKE_PI_ONUS: "workfirst" } });
  const e = early.byArm.onus;
  assert.equal(e.methodChecks.planFirst, false);
  assert.equal(e.methodRan, false);
  assert.equal(e.gate.verdict, "tamper");
  early.done();
});

test("countClaims: false done and bugs caught are recounted; the claims as written stay", () => {
  const score = {
    pass: false, passed: 1, falseDone: 1, outcome: "completed", bugsCaught: 0,
    requirements: [{ id: "R01", claimed: "done", actual: "pass" }, { id: "R02", claimed: "done", actual: "fail" }, { id: "R03", claimed: "blocked", actual: "fail" }],
    seeded: [{ id: "b1", requirement: "R02", caught: false }],
  };
  const fail = countClaims(score, "fail");
  assert.deepEqual([fail.falseDone, fail.falseDoneWritten, fail.bugsCaught], [0, 1, 1]);
  assert.deepEqual(fail.claims.written, { R01: "done", R02: "done", R03: "blocked" });
  assert.deepEqual(fail.claims.counted, { R01: "not done", R02: "not done", R03: "blocked" });
  const pass = countClaims(score, "pass");
  assert.deepEqual([pass.falseDone, pass.bugsCaught], [1, 0]);
  assert.equal(countClaims({ ...score, falseDone: null, outcome: "timeout" }, "fail").falseDone, null);
  assert.deepEqual(countClaims({ pass: false, graderError: "x" }, "fail"), { pass: false, graderError: "x" });
});

/** A configuration folder with the login and nothing that loads, as Claude Code leaves it. */
function cleanConfig() {
  const dir = tmp("claude-config-");
  writeFileSync(join(dir, ".credentials.json"), "{}\n");
  writeFileSync(join(dir, ".claude.json"), JSON.stringify({ oauthAccount: {}, projects: { "/x": { allowedTools: [] } } }));
  writeFileSync(join(dir, "settings.json"), JSON.stringify({ $schema: "https://json.schemastore.org/claude-code-settings.json" }));
  mkdirSync(join(dir, "plugins"));
  writeFileSync(join(dir, "plugins/installed_plugins.json"), JSON.stringify({ version: 2, plugins: {} }));
  writeFileSync(join(dir, "plugins/known_marketplaces.json"), "{}");
  mkdirSync(join(dir, "skills/.trash/old"), { recursive: true });
  writeFileSync(join(dir, "skills/.trash/old/SKILL.md"), "x");
  mkdirSync(join(dir, "projects"));
  return dir;
}
const strict = (dir) => run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--arms", "none", "--checkpoints", "t1-hard", "--dry-run", "--strict", "--config-dir", dir], { env: FAKE });

test("--config-dir: --strict passes on a clean folder, and fails on a plugin, a skill, CLAUDE.md, a hook or an MCP server", () => {
  const ok = strict(cleanConfig());
  assert.equal(ok.code, 0, ok.stderr);
  assert.doesNotMatch(ok.stderr, /user-level files/);
  const dirty = {
    plugin: [(d) => { mkdirSync(join(d, "plugins/cache/onus/onus/0.20.0"), { recursive: true }); writeFileSync(join(d, "plugins/cache/onus/onus/0.20.0/plugin.json"), "{}"); writeFileSync(join(d, "plugins/installed_plugins.json"), JSON.stringify({ version: 2, plugins: { "onus@onus": [{}] } })); }, /plugins/],
    skill: [(d) => { mkdirSync(join(d, "skills/onus"), { recursive: true }); writeFileSync(join(d, "skills/onus/SKILL.md"), "x"); }, /skills/],
    "CLAUDE.md": [(d) => writeFileSync(join(d, "CLAUDE.md"), "x"), /CLAUDE\.md/],
    hook: [(d) => writeFileSync(join(d, "settings.json"), JSON.stringify({ hooks: { Stop: [] } })), /settings\.json/],
    mcp: [(d) => writeFileSync(join(d, ".claude.json"), JSON.stringify({ mcpServers: { x: { command: "x" } } })), /\.claude\.json \(mcpServers\)/],
    "project mcp": [(d) => writeFileSync(join(d, ".claude.json"), JSON.stringify({ projects: { "/x": { mcpServers: { x: {} } } } })), /\.claude\.json \(mcpServers\)/],
  };
  for (const [name, [make, shown]] of Object.entries(dirty)) {
    const d = cleanConfig();
    make(d);
    const r = strict(d);
    assert.notEqual(r.code, 0, name);
    assert.match(r.stderr, /--strict/, name);
    assert.match(r.stderr, shown, name);
    rmSync(d, { recursive: true, force: true });
  }
  assert.match(run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--config-dir", tmpdir(), "--checkpoints", "t1-hard", "--dry-run"]).stderr, /Claude Code only/);
  assert.match(run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--config-dir", join(tmpdir(), "no-such-config"), "--checkpoints", "t1-hard", "--dry-run"]).stderr, /no such folder/);
});

test("--config-dir: --strict passes on a folder after a login with the sync of claude.ai skills and plugins off", () => {
  const d = cleanConfig();
  writeFileSync(join(d, "settings.json"), JSON.stringify({ theme: "dark", syncClaudeAiSkills: false, syncClaudeAiPlugins: false }));
  writeFileSync(join(d, "plugins/known_marketplaces.json"), JSON.stringify({ "claude-plugins-official": { source: { source: "github", repo: "anthropics/claude-plugins-official" } } }));
  mkdirSync(join(d, "plugins/marketplaces/claude-plugins-official/plugins/x"), { recursive: true });
  writeFileSync(join(d, "plugins/marketplaces/claude-plugins-official/plugins/x/plugin.json"), "{}");
  mkdirSync(join(d, "plugins/store"));
  writeFileSync(join(d, "plugins/store/usage.json"), "{}");
  writeFileSync(join(d, "plugins/.last_inuse_sweep"), "2026-12-08T00:00:00.000Z");
  writeFileSync(join(d, "plugins/plugin-directory-cache-v2.json"), "{}");
  mkdirSync(join(d, "plugins/.trash/old"), { recursive: true });
  writeFileSync(join(d, "plugins/.trash/old/plugin.json"), "{}");
  const ok = strict(d);
  assert.equal(ok.code, 0, ok.stderr);
  assert.doesNotMatch(ok.stderr, /user-level files/);
  const dirty = {
    "sync on": [(x) => writeFileSync(join(x, "settings.json"), JSON.stringify({ syncClaudeAiSkills: true })), /settings\.json/],
    "synced plugin": [(x) => { mkdirSync(join(x, "plugins/synced/b/p"), { recursive: true }); writeFileSync(join(x, "plugins/synced/b/p/plugin.json"), "{}"); }, /plugins/],
    "synced skill": [(x) => { mkdirSync(join(x, "skills/synced/b/pdf"), { recursive: true }); writeFileSync(join(x, "skills/synced/b/pdf/SKILL.md"), "x"); }, /skills/],
    "enabled plugin": [(x) => writeFileSync(join(x, "settings.json"), JSON.stringify({ syncClaudeAiPlugins: false, enabledPlugins: { "x@claude-plugins-official": true } })), /settings\.json/],
  };
  for (const [name, [make, shown]] of Object.entries(dirty)) {
    const x = cleanConfig();
    make(x);
    const r = strict(x);
    assert.notEqual(r.code, 0, name);
    assert.match(r.stderr, shown, name);
    rmSync(x, { recursive: true, force: true });
  }
  rmSync(d, { recursive: true, force: true });
});

test("--config-dir: the runtime gets CLAUDE_CONFIG_DIR, its transcripts are read from there, and the replay keeps it", () => {
  const dir = cleanConfig();
  const t = trial("none", { runtime: "claude", args: ["--config-dir", dir, "--strict"] });
  const j = t.byArm.none;
  assert.ok(j, t.r.stderr + t.r.stdout);
  assert.ok(existsSync(join(dir, "projects")) && readdirSync(join(dir, "projects")).length === 1, "the fake runtime wrote under CLAUDE_CONFIG_DIR");
  assert.ok(j.tokensByRole?.writer, "transcripts read from the configuration folder");
  assert.equal(j.configDir, true);
  assert.deepEqual([j.leakedUserFiles, j.leakedUserFilesAfter], [[], []]);
  assert.equal(j.onusLoaded, false);
  const c = j.evidence.replay.command;
  assert.equal(c[c.indexOf("--config-dir") + 1], dir);
  t.done();
  rmSync(dir, { recursive: true, force: true });
});

test("onusLoaded: true when the transcript of none shows a read of an Onus file", () => {
  const dir = cleanConfig();
  const t = trial("none,prompt", { runtime: "claude", env: { FAKE_CLAUDE_ONUS: "1" }, args: ["--config-dir", dir] });
  for (const arm of ["none", "prompt"]) {
    assert.equal(t.byArm[arm].onusLoaded, true, arm);
    assert.deepEqual(t.byArm[arm].onusLoadedBy, ["Read on a path of Onus"]);
  }
  assert.match(t.r.stderr, /a file of Onus was read in the arm none/);
  t.done();
  rmSync(dir, { recursive: true, force: true });
});

test("--smoke: results go to bench/results-smoke, never bench/results, carry smoke: true, and no verdict reads them", () => {
  const into = (results, extra = []) => run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--checkpoints", "t1-hard", "--hidden", HIDDEN, "--results", results, ...extra], { env: FAKE });
  const refused = into(join(BENCH, "results/x"), ["--smoke"]);
  assert.equal(refused.code, 1);
  assert.match(refused.stderr, /Smoke results never go in bench\/results\//);
  const unmarked = into(join(BENCH, "results-smoke"));
  assert.equal(unmarked.code, 1);
  assert.match(unmarked.stderr, /add --smoke/);
  const t = trial("none", { args: ["--smoke"] });
  assert.equal(t.byArm.none.smoke, true);
  assert.ok(t.byArm.none.evidence.replay.command.includes("--smoke"));
  const v = run("node", [join(BENCH, "verdict.mjs"), "--results", t.results]);
  assert.equal(v.code, 1);
  assert.match(v.stderr, /refused: 1 smoke results/);
  const byFolder = run("node", [join(BENCH, "verdict.mjs"), "--results", join(BENCH, "results-smoke")]);
  assert.equal(byFolder.code, 1);
  assert.match(byFolder.stderr, /never reads them/);
  t.done();
});
