import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { BRIEF_FORMS, cutLine, decidedLines, formRank, launchLine, limitPart } from "./onus-lead.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const check = (level, needs) => `// level: ${level}\nimport { readFileSync } from "node:fs";\nif (!readFileSync("app.txt", "utf8").includes(${JSON.stringify(needs)})) { console.log("no ${needs}"); process.exit(1); }\nconsole.log("app.txt has ${needs}");\n`;

/** A fixture repository: sprint s1 locked with `checks` ({ name: needs }), the plan commit, then the work commit. */
function fixture({ checks = { "1-hello.mjs": "hello" }, levels = {}, coverage = [], work = { "app.txt": "hello\n" } } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-brief-")));
  const sh = (cmd, ...args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => { const r = sh("git", ...args); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (m) => { git("add", "-A"); git("commit", "-q", "-m", m); };
  const onus = (...args) => sh("node", CLI, ...args);
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing\n");
  commit("base");
  put("acceptance/s1/REQUEST.md", "s1\n");
  for (const [name, needs] of Object.entries(checks)) put(`acceptance/s1/${name}`, check(levels[name] ?? "surface", needs));
  if (coverage.length) put("acceptance/s1/COVERAGE.md", `# Coverage\n\n${coverage.join("\n")}\n`);
  assert.equal(onus("lock", "s1", "--no-tests").status, 0);
  commit("plan");
  for (const [f, t] of Object.entries(work)) put(f, t);
  commit("work");
  return { root, put, commit, onus, read: (f) => readFileSync(join(root, f), "utf8"), brief: () => onus("brief", "s1"), done: () => rmSync(root, { recursive: true, force: true }) };
}

/** The lines of a part `## <name>` of a page, or null. */
const part = (out, name) => {
  const rows = out.split("\n"), i = rows.indexOf(`## ${name}`);
  if (i < 0) return null;
  const end = rows.findIndex((r, k) => k > i && r.startsWith("## "));
  return rows.slice(i + 1, end < 0 ? undefined : end).filter(Boolean);
};

test("brief: a line of more than 100 characters is cut to 99 and the mark … is the 100th", () => {
  assert.equal(cutLine("x".repeat(100)), "x".repeat(100));
  const cut = cutLine("y".repeat(150));
  assert.equal([...cut].length, 100);
  assert.equal(cut, `${"y".repeat(99)}…`);
});

test("brief: a part shows 5 lines at most, then and N more: <path>", () => {
  assert.deepEqual(limitPart(["a", "b"], "f.md"), ["a", "b"]);
  const seven = ["1", "2", "3", "4", "5", "6", "7"];
  assert.deepEqual(limitPart(seven, "evidence/s1.md"), ["1", "2", "3", "4", "5", "and 2 more: evidence/s1.md"]);
});

test("brief: decided.md lines in the form are choices; a - line with not three fields is a fault; other lines are not read", () => {
  const { choices, faults } = decidedLines("# Decided\n\n- a.mjs:3 | the mark is … | one character\n- - | the base is sprint/M3 | the request says so\ntext\n- two | fields\n");
  assert.deepEqual(choices, ["a.mjs:3: the mark is … (one character)", "the base is sprint/M3 (the request says so)"]);
  assert.deepEqual(faults, ["decided.md line 6 is not in the form"]);
});

test("brief: the Launch line of .onus/surface.md, as a line or as the first line under ## Launch", () => {
  assert.equal(launchLine("Launch: `npm start`\nReady: x\n"), "npm start");
  assert.equal(launchLine("# Surface\n\n## Launch\n\n`node server.mjs`\n\n## Ready\n"), "node server.mjs");
  assert.equal(launchLine("## Ready\nx\n"), null);
});

test("brief: What changed shows a path with characters outside ASCII as the path, not in git's quoted form", () => {
  const f = fixture({ work: { "app.txt": "hello\n", "文件.txt": "x\n" } });
  try {
    assert.equal(f.onus("verify", "s1").status, 0);
    const r = f.brief();
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(part(r.stdout, "What changed"), ["- app.txt +1 -1", "- 文件.txt +1 -0"]);
  } finally { f.done(); }
});

test("brief: the four forms in a fixture repository, each with its Next, and no file written", () => {
  const safe = fixture();
  const look = fixture({ coverage: ["- not covered: the colour", "- not verified: the mail"] });
  const blocked = fixture({ checks: { "1-hello.mjs": "hello", "2-world.mjs": "world" } });
  const tamper = fixture();
  try {
    assert.equal(safe.onus("verify", "s1").status, 0);
    const before = safe.read("evidence/s1.md");
    let r = safe.brief();
    assert.equal(r.status, 0, r.stderr);
    assert.equal(part(r.stdout, "The result and the action")[0], `**${BRIEF_FORMS.safe}**`);
    assert.equal(BRIEF_FORMS.safe, "passed, safe to merge");
    assert.deepEqual(part(r.stdout, "Next"), ["Merge the PR."]);
    assert.equal(part(r.stdout, "Look at these"), null);
    assert.deepEqual(part(r.stdout, "What changed"), ["- app.txt +1 -1"]);
    assert.deepEqual(part(r.stdout, "Try it"), ["- `node acceptance/s1/1-hello.mjs`"]);
    assert.equal(safe.read("evidence/s1.md"), before);

    assert.equal(look.onus("verify", "s1").status, 0);
    r = look.brief();
    assert.ok(r.stdout.includes("**passed, look at 2 things first**"), r.stdout);
    assert.deepEqual(part(r.stdout, "Look at these"), ["- not covered: the colour", "- not verified: the mail"]);
    assert.deepEqual(part(r.stdout, "Next"), ['Read the 2 lines of "Look at these", then merge or ask for a change.']);

    blocked.put("acceptance/s1/BLOCKED.md", "criterion: 2-world.mjs\nmissing: a world service\ntried: a stub\n");
    assert.equal(blocked.onus("verify", "s1").status, 3);
    r = blocked.brief();
    assert.ok(r.stdout.includes("**blocked, the owner decides**"), r.stdout);
    assert.deepEqual(part(r.stdout, "Next"), ["The owner decides: a world service"]);

    tamper.put("acceptance/s1/1-hello.mjs", `${tamper.read("acceptance/s1/1-hello.mjs")}// changed\n`);
    assert.equal(tamper.onus("verify", "s1").status, 2);
    r = tamper.brief();
    assert.ok(r.stdout.includes("**tamper, do not merge**"), r.stdout);
    assert.deepEqual(part(r.stdout, "Next"), ["Do not merge: changed: 1-hello.mjs"]);
  } finally { for (const f of [safe, look, blocked, tamper]) f.done(); }
});

test("brief: in a fixture, a part of more than 5 lines ends with and N more, a long line is cut, and Try it goes surface, test, structure", () => {
  const long = `- not covered: ${"word ".repeat(30)}end`;
  const f = fixture({
    checks: { "1-a.mjs": "hello", "2-b.mjs": "hello", "3-c.mjs": "hello" }, levels: { "1-a.mjs": "structure", "2-b.mjs": "test" },
    coverage: [long, ...Array.from({ length: 6 }, (_, i) => `- not verified: line ${i + 1}`)],
  });
  try {
    assert.equal(f.onus("verify", "s1").status, 0);
    f.put("evidence/s1/decided.md", "- app.txt:1 | the greeting | the request\n");
    const r = f.brief();
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes("**passed, look at 7 things first**"), r.stdout);
    const look = part(r.stdout, "Look at these");
    assert.equal(look.length, 6);
    assert.equal(look[5], "- and 2 more: evidence/s1.md");
    assert.equal(look[0], `${long.slice(0, 99)}…`);
    assert.ok(r.stdout.split("\n").every((l) => [...l].length <= 100));
    assert.deepEqual(part(r.stdout, "Decided for you"), ["- app.txt:1: the greeting (the request)"]);
    assert.deepEqual(part(r.stdout, "Try it"), ["3-c.mjs", "2-b.mjs", "1-a.mjs"].map((c) => `- \`node acceptance/s1/${c}\``));
  } finally { f.done(); }
});

test("brief: a fail, no evidence file, or evidence of another work state print one line, no page, exit 1", () => {
  const failed = fixture({ checks: { "1-hello.mjs": "hello", "2-world.mjs": "world" } });
  const moved = fixture();
  try {
    let r = failed.brief();
    assert.equal(r.status, 1);
    assert.match(r.stderr.trim(), /^onus: brief: no evidence\/s1\.md\. Run onus verify s1\.$/);
    assert.equal(r.stdout, "");
    assert.equal(failed.onus("verify", "s1").status, 1);
    r = failed.brief();
    assert.equal(r.status, 1);
    assert.equal(r.stderr.trim().split("\n").length, 1);
    assert.match(r.stderr, /fail, these did not pass: 2-world\.mjs/);
    assert.equal(moved.onus("verify", "s1").status, 0);
    moved.put("app.txt", "hello\nmore\n");
    r = moved.brief();
    assert.equal(r.status, 1);
    assert.match(r.stderr.trim(), /another work state\. Run onus verify s1\.$/);
    assert.equal(r.stdout, "");
  } finally { failed.done(); moved.done(); }
});

/**
 * A sprint branch in a fixture: `main` with the requests of `base` locked (never verified), then branch `work` with
 * each request of `requests` in turn: the lock, the plan commit, its work, `onus verify`, the evidence commit; so the
 * evidence of an earlier request is of an older work state, as on a real sprint branch. A request: { name, coverage,
 * kind: "safe" | "blocked" | "tamper" | "fail", verify: false for no evidence file }. `mark` makes a branch `mid`
 * before the request of that index.
 */
function sprintFixture({ base = [], requests, mark = null }) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-brief-sprint-")));
  const sh = (cmd, ...args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => { const r = sh("git", ...args); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (f) => readFileSync(join(root, f), "utf8");
  const commit = (m) => { git("add", "-A"); git("commit", "-q", "--allow-empty", "-m", m); };
  const onus = (...args) => sh("node", CLI, ...args);
  const lock = (q) => {
    put(`acceptance/${q.name}/REQUEST.md`, `${q.name}\n`);
    put(`acceptance/${q.name}/1-hello.mjs`, check("surface", `hello ${q.name}`));
    if (q.kind === "blocked" || q.kind === "fail") put(`acceptance/${q.name}/2-world.mjs`, check("surface", "world"));
    if (q.coverage?.length) put(`acceptance/${q.name}/COVERAGE.md`, `# Coverage\n\n${q.coverage.join("\n")}\n`);
    assert.equal(onus("lock", q.name, "--no-tests").status, 0);
    commit(`plan: ${q.name}`);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing\n");
  commit("base");
  for (const q of base) lock(q);
  git("checkout", "-q", "-b", "work");
  requests.forEach((q, i) => {
    if (i === mark) git("branch", "mid");
    lock(q);
    put("app.txt", `${read("app.txt")}hello ${q.name}\n`);
    commit(`work: ${q.name}`);
    if (q.kind === "blocked") put(`acceptance/${q.name}/BLOCKED.md`, "criterion: 2-world.mjs\nmissing: a world service\ntried: a stub\n");
    if (q.kind === "tamper") put(`acceptance/${q.name}/1-hello.mjs`, `${read(`acceptance/${q.name}/1-hello.mjs`)}// changed\n`);
    if (q.verify !== false) onus("verify", q.name);
    commit(`evidence: ${q.name}`);
  });
  return { root, onus, sprint: (...args) => onus("brief", "--sprint", ...args), done: () => rmSync(root, { recursive: true, force: true }) };
}

test("brief --sprint: the order of the forms from the worst is tamper, blocked, look first, safe to merge", () => {
  const forms = ["passed, safe to merge", "passed, look at 3 things first", "blocked, the owner decides", "tamper, do not merge"];
  assert.deepEqual([...forms].sort((a, b) => formRank(a) - formRank(b)), ["tamper, do not merge", "blocked, the owner decides", "passed, look at 3 things first", "passed, safe to merge"]);
  assert.equal(formRank(BRIEF_FORMS.tamper), 0);
  assert.equal(formRank(BRIEF_FORMS.look(1)), 2);
});

test("brief --sprint: in a fixture, the requests the branch adds against main or --base, the worst first, the joined Look at these, one Next", () => {
  const f = sprintFixture({
    base: [{ name: "old" }],
    requests: [
      { name: "a-look", coverage: ["- not covered: the colour", "- not verified: the mail"] },
      { name: "b-safe" }, { name: "c-blocked", kind: "blocked" }, { name: "d-look", coverage: ["- not covered: the speed"] },
    ],
    mark: 2,
  });
  try {
    assert.equal(f.onus("brief", "a-look").status, 1, "the evidence of a-look is of an older work state");
    let r = f.sprint();
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(part(r.stdout, "The result and the action"), [
      "**blocked, the owner decides (4 requests)**",
      "- c-blocked: blocked, the owner decides",
      "- a-look: passed, look at 2 things first",
      "- d-look: passed, look at 1 things first",
      "- b-safe: passed, safe to merge",
    ]);
    assert.deepEqual(part(r.stdout, "Look at these"), ["- a-look: not covered: the colour", "- a-look: not verified: the mail", "- d-look: not covered: the speed"]);
    assert.deepEqual(part(r.stdout, "Next"), ["c-blocked: The owner decides: a world service"]);
    assert.ok(!r.stdout.includes("old"), r.stdout);
    r = f.sprint("--base", "mid");
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(part(r.stdout, "The result and the action"), ["**blocked, the owner decides (2 requests)**", "- c-blocked: blocked, the owner decides", "- d-look: passed, look at 1 things first"]);
    r = f.sprint("--base", "no-such-ref");
    assert.equal(r.status, 1);
  } finally { f.done(); }
});

test("brief --sprint: each part shows 5 lines, then and N more: <evidence files>; a long line is cut after the sprint name", () => {
  const long = `- not covered: ${"word ".repeat(30)}end`;
  const f = sprintFixture({ requests: [
    { name: "l1", coverage: [long, "- not verified: two", "- not verified: three"] },
    { name: "l2", coverage: ["- not covered: one", "- not covered: two", "- not covered: three"] },
    ...[1, 2, 3, 4].map((i) => ({ name: `s${i}` })),
  ] });
  try {
    const r = f.sprint();
    assert.equal(r.status, 0, r.stderr);
    const top = part(r.stdout, "The result and the action");
    assert.equal(top[0], "**passed, look at 6 things first (6 requests)**");
    assert.equal(top.length, 7);
    assert.equal(top[6], "- and 1 more: evidence/s4.md");
    const look = part(r.stdout, "Look at these");
    assert.equal(look.length, 6);
    assert.equal(look[5], "- and 1 more: evidence/l2.md");
    assert.equal(look[0], `${`- l1: ${long.slice(2)}`.slice(0, 99)}…`);
    assert.ok(r.stdout.split("\n").every((l) => [...l].length <= 100));
  } finally { f.done(); }
});

test("brief --sprint: a request with no page is worst of all: its one line, no page, exit 1", () => {
  const none = sprintFixture({ requests: [{ name: "t", kind: "tamper" }, { name: "n", verify: false }] });
  const failed = sprintFixture({ requests: [{ name: "p" }, { name: "f", kind: "fail" }] });
  try {
    let r = none.sprint();
    assert.equal(r.status, 1);
    assert.equal(r.stdout, "");
    assert.equal(r.stderr.trim(), "onus: brief: n: no evidence/n.md. Run onus verify n. (2 requests)");
    r = failed.sprint();
    assert.equal(r.status, 1);
    assert.match(r.stderr.trim(), /^onus: brief: f: fail, these did not pass: 2-world\.mjs\. Evidence: evidence\/f\.md \(2 requests\)$/);
  } finally { none.done(); failed.done(); }
});
