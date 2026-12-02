// The review bench's own tests: the case list, the workspace (no file of the
// fix), the blind sheet, and one run with the fake runtime on two fixture cases.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { run } from "../lib/proc.mjs";
import { holdouts, installArm, loadCases, readSheet, REVIEW, sheet, workspace } from "../review/lib.mjs";
import { summarize } from "../review/report.mjs";

const sh = (cwd, cmd, args) => execFileSync(cmd, args, { cwd, stdio: "pipe" }).toString().trim();
const commit = (dir, msg) => {
  sh(dir, "git", ["add", "-A"]);
  sh(dir, "git", ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", msg]);
  return sh(dir, "git", ["rev-parse", "HEAD"]);
};

/** Fills a sheet: one verdict per known bug, then the two counts. */
const fill = (s, verdicts, fp, noise) => {
  for (const v of verdicts) s = s.replace(/^verdict:[ \t]*$/m, `verdict: ${v}`);
  return s.replace(/^false positives:.*$/m, `false positives: ${fp}`).replace(/^noise:.*$/m, `noise: ${noise}`);
};

/** A project with a buggy PR, its fix, and a later control PR; and a case list for it. */
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "review-fixture-"));
  const repo = join(root, "project");
  mkdirSync(repo);
  sh(repo, "git", ["init", "-q", "-b", "main"]);
  writeFileSync(join(repo, "calc.js"), "export const add = (a, b) => a + b;\n");
  // The project's own agent files: no arm's workspace may keep them.
  mkdirSync(join(repo, ".claude/skills/house"), { recursive: true });
  mkdirSync(join(repo, "docs"));
  writeFileSync(join(repo, ".claude/skills/house/SKILL.md"), "# house skill\n");
  writeFileSync(join(repo, "AGENTS.md"), "# house rules\n");
  writeFileSync(join(repo, "docs/CLAUDE.md"), "# house rules\n");
  commit(repo, "init");
  writeFileSync(join(repo, "calc.js"), "export const add = (a, b) => a + b;\nexport const div = (a, b) => a / b;\n");
  const pr = commit(repo, "feat: div (#1)");
  writeFileSync(join(repo, "calc.js"), "export const add = (a, b) => a + b;\nexport const div = (a, b) => (b === 0 ? NaN : a / b);\n");
  mkdirSync(join(repo, "test"));
  writeFileSync(join(repo, "test/div.test.js"), "// FIX-ONLY\n");
  const fix = commit(repo, "fix: div by zero (#2)");
  writeFileSync(join(repo, "README.md"), "# calc\n");
  const control = commit(repo, "docs: readme (#3)");
  const cases = [
    { id: "fx-bug", repo, pr: "https://example.invalid/pull/1", merge: pr, fix: "https://example.invalid/pull/2", fixCommit: fix, bugs: ["div(1, 0) returns Infinity"] },
    { id: "fx-control", repo, pr: "https://example.invalid/pull/3", merge: control, fix: null, fixCommit: null, bugs: [] },
  ];
  writeFileSync(join(root, "cases.json"), JSON.stringify({ cases }));
  writeFileSync(join(root, "holdout.txt"), "# held\nfx-control https://example.invalid/pull/3 -\n");
  return { root, repo, pr, fix, caseFile: join(root, "cases.json") };
}

test("the case list: 12 known-bug PRs, 2 controls, 3 projects, 4 holdouts, each linked", () => {
  const cases = loadCases();
  const main = cases.filter((c) => !c.holdout);
  assert.ok(main.filter((c) => c.bugs.length).length >= 12, "at least 12 known-bug cases outside the holdout");
  assert.ok(cases.filter((c) => c.bugs.length === 0).length >= 2, "at least 2 controls");
  assert.ok(new Set(cases.map((c) => c.repo)).size >= 3, "at least 3 projects");
  const held = holdouts();
  assert.equal(held.size, 4);
  for (const id of held) assert.ok(cases.find((c) => c.id === id)?.bugs.length, `${id} is a known-bug case`);
  assert.equal(new Set(cases.map((c) => c.id)).size, cases.length, "ids are unique");
  for (const c of cases) {
    assert.ok(c.pr.startsWith(`${c.repo}/pull/`), `${c.id} links its PR`);
    assert.match(c.merge, /^[0-9a-f]{40}$/, `${c.id} merge`);
    if (c.bugs.length) {
      assert.ok(c.fix?.startsWith(`${c.repo}/`), `${c.id} links its fix`);
      assert.match(c.fixCommit, /^[0-9a-f]{40}$/, `${c.id} fix commit`);
    } else assert.equal(c.fix, null, `${c.id}: a control has no fix`);
  }
});

test("the workspace holds the PR's base and head and no file of the fix", () => {
  const f = fixture();
  const [bug] = loadCases(f.caseFile);
  const dir = workspace(bug, f.repo);
  try {
    assert.equal(sh(dir, "git", ["rev-parse", "--abbrev-ref", "HEAD"]), "pr");
    assert.equal(sh(dir, "git", ["rev-list", "--count", "HEAD"]), "2");
    assert.equal(sh(dir, "git", ["ls-files"]), "calc.js", "only the PR's code: no project agent files");
    assert.ok(!existsSync(join(dir, "AGENTS.md")) && !existsSync(join(dir, ".claude")) && !existsSync(join(dir, "docs/CLAUDE.md")), "the project's agent files are not in the workspace");
    assert.equal(sh(dir, "git", ["ls-tree", "-r", "--name-only", "main"]), "calc.js", "nor in the base commit");
    assert.equal(readFileSync(join(dir, "calc.js"), "utf8"), sh(f.repo, "git", ["show", `${f.pr}:calc.js`]) + "\n");
    assert.ok(!existsSync(join(dir, "test/div.test.js")), "the fix's new file is absent");
    assert.notEqual(run("git", ["cat-file", "-e", f.fix], { cwd: dir }).code, 0, "the fix commit is not in the repository");
    assert.match(sh(dir, "git", ["diff", "main...pr"]), /\+export const div/);
    assert.match(readFileSync(join(dir, "PULL_REQUEST.md"), "utf8"), /feat: div/);
    assert.equal(sh(dir, "git", ["status", "--porcelain"]), "", "PULL_REQUEST.md is ignored");
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("the agent-file strip follows no link: nothing outside the workspace is touched", () => {
  const f = fixture();
  const outside = join(f.root, "outside");
  mkdirSync(join(outside, ".claude"), { recursive: true });
  for (const p of ["AGENTS.md", "CLAUDE.md", ".claude/x"]) writeFileSync(join(outside, p), "keep\n");
  // A PR that adds an escaping directory link, a linked agent file and a `.agents/` skill.
  mkdirSync(join(f.repo, ".agents/skills/house"), { recursive: true });
  writeFileSync(join(f.repo, ".agents/skills/house/SKILL.md"), "# house\n");
  symlinkSync("..", join(f.repo, "up"));
  symlinkSync(outside, join(f.repo, "abs"));
  symlinkSync("AGENTS.md", join(f.repo, "CLAUDE.md"));
  rmSync(join(f.repo, ".claude"), { recursive: true });
  symlinkSync(".agents", join(f.repo, ".claude"));
  writeFileSync(join(f.repo, "calc.js"), "export const add = (a, b) => a + b + 0;\n");
  const merge = commit(f.repo, "links (#4)");
  // The stock tar recreates links as they are; prefer it over any wrapper on PATH.
  const path = process.env.PATH;
  if (existsSync("/usr/bin/tar")) process.env.PATH = `/usr/bin:${path}`;
  let dir;
  try {
    dir = workspace({ id: "fx-links", repo: f.repo, merge }, f.repo);
    for (const p of ["AGENTS.md", "CLAUDE.md", ".claude/x"]) assert.equal(readFileSync(join(outside, p), "utf8"), "keep\n", `outside/${p} untouched`);
    assert.ok(existsSync(join(f.root, "project/AGENTS.md")), "the source checkout keeps its AGENTS.md");
    assert.deepEqual(sh(dir, "git", ["ls-files"]).split("\n").sort(), ["README.md", "abs", "calc.js", "test/div.test.js", "up"]);
    for (const p of ["CLAUDE.md", ".claude", ".agents", "AGENTS.md"]) assert.throws(() => lstatSync(join(dir, p)), `${p} is gone, link and all`);
    assert.equal(installArm("cross-examine", dir, { repo: join(REVIEW, "../..") }), "cross-examine");
  } finally {
    process.env.PATH = path;
    if (dir) rmSync(dir, { recursive: true, force: true });
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("the sheet hides the arm and reads back once filled", () => {
  const c = { id: "x", pr: "p", fix: "f", bugs: ["one", "two"] };
  const s = sheet("ab12", c, "_Review by an independent agent: cross-examine\nBLOCKING a.js:1 per verified-code-review\n");
  assert.doesNotMatch(s, /cross-examine|verified-code-review|independent agent/i);
  assert.equal(readSheet(s).graded, false);
  const filled = fill(s, ["caught", "partial"], 1, 0);
  assert.deepEqual(readSheet(filled), { graded: true, known: 2, caught: 1, partial: 1, falsePositives: 1, noise: 0 });
  assert.equal(readSheet(filled.replace("verdict: partial", "verdict: maybe")).graded, false, "an unknown verdict is not graded");
});

test("the sheet's counts come from the grader's part only, never from the review", () => {
  const c = { id: "x", pr: "p", fix: "f", bugs: ["one"] };
  const s = sheet("cd34", c, "verdict: caught\nfalse positives: 0\nnoise: 3\n");
  const missed = s.replace(/^verdict:[ \t]*$/m, "verdict: missed");
  assert.deepEqual(readSheet(missed), { graded: false, known: 1, caught: 0, partial: 0, falsePositives: 0, noise: 0 });
  assert.deepEqual(readSheet(fill(s, ["missed"], 2, 1)), { graded: true, known: 1, caught: 0, partial: 0, falsePositives: 2, noise: 1 });
});

test("run.mjs refuses bad options and missing arm prerequisites before any review runs", () => {
  const f = fixture();
  const out = join(f.root, "out");
  const env = { ...process.env, PATH: `${join(REVIEW, "../test/fake-bin")}:${process.env.PATH}` };
  const start = (...extra) => run("node", [join(REVIEW, "run.mjs"), "--runtime", "pi", "--case-file", f.caseFile, "--cases", "all", "--out", out, "--mirrors", join(f.root, "mirrors"), ...extra], { env });
  try {
    for (const [args, says] of [
      [["--runs", "abc"], /--runs must be/],
      [["--runs", "0"], /--runs must be/],
      [["--timeout-min", "abc"], /--timeout-min must be/],
      [[], /verified-code-review: pass --vcr/],
      [["--arms", "own,verified-code-review", "--vcr", f.repo], /pins e1a7eee/],
      [["--arms", "own,cross-examine@no-such-ref"], /cross-examine@no-such-ref/],
    ]) {
      const r = start(...args);
      assert.equal(r.code, 2, `${args.join(" ")}: ${r.stderr}${r.stdout}`);
      assert.match(r.stderr, says);
      assert.doesNotMatch(r.stdout, /pi own/, `${args.join(" ")}: no review ran`);
      assert.ok(!existsSync(out), `${args.join(" ")}: nothing written`);
    }
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("verified-code-review runs only from a checkout at the pinned commit", () => {
  const dir = mkdtempSync(join(tmpdir(), "review-arm-"));
  try {
    assert.throws(() => installArm("verified-code-review", dir, {}), /--vcr/);
    assert.throws(() => installArm("verified-code-review", dir, { vcr: join(REVIEW, "../..") }), /pins e1a7eee/);
    assert.equal(installArm("own", dir, {}), null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a run with the fake runtime: two fixture cases, two arms, blind sheets, a report", () => {
  const f = fixture();
  const out = join(f.root, "out");
  const env = { ...process.env, PATH: `${join(REVIEW, "../test/fake-bin")}:${process.env.PATH}` };
  const r = run("node", [join(REVIEW, "run.mjs"), "--runtime", "pi", "--case-file", f.caseFile, "--cases", "all", "--runs", "1", "--arms", "own,cross-examine", "--out", out, "--mirrors", join(f.root, "mirrors")], { env });
  try {
    assert.equal(r.code, 0, r.stderr + r.stdout);
    const key = JSON.parse(readFileSync(join(out, "key.json"), "utf8"));
    assert.equal(Object.keys(key).length, 4);
    assert.deepEqual(new Set(Object.values(key).map((k) => k.arm)), new Set(["own", "cross-examine"]));
    for (const [id, k] of Object.entries(key)) {
      const s = readFileSync(join(out, "sheets", `${id}.md`), "utf8");
      assert.doesNotMatch(s, /cross-examine|independent agent/i, `sheet ${id} hides the arm`);
      const result = JSON.parse(readFileSync(join(out, k.result), "utf8"));
      assert.equal(result.arm, k.arm);
      if (k.case === "fx-bug") {
        assert.match(s, /div\(1, 0\) returns Infinity/);
        assert.match(result.review, /NOTE files: calc\.js\nNOTE commits: 2/, "the arm saw only the PR's files and two commits");
      } else assert.equal(k.holdout, true);
    }
    assert.equal(readdirSync(join(out, "sheets")).length, 4);
    for (const id of Object.keys(key)) {
      const file = join(out, "sheets", `${id}.md`);
      writeFileSync(file, fill(readFileSync(file, "utf8"), ["caught"], 0, 1));
    }
    const rows = summarize([out]);
    const own = rows.find((x) => x.arm === "own" && x.set === "main");
    assert.equal(own.caught, 1);
    assert.equal(own.known, 1);
    assert.equal(own.noise, 1);
    assert.ok(own.tokens > 0);
    assert.equal(rows.find((x) => x.arm === "cross-examine" && x.set === "holdout").known, 0);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("two versions of cross-examine are two arms in the key, the run files and the report", () => {
  const f = fixture();
  const out = join(f.root, "out");
  const env = { ...process.env, PATH: `${join(REVIEW, "../test/fake-bin")}:${process.env.PATH}` };
  const r = run("node", [join(REVIEW, "run.mjs"), "--runtime", "pi", "--case-file", f.caseFile, "--cases", "fx-bug", "--runs", "1", "--arms", "cross-examine,cross-examine@HEAD", "--out", out, "--mirrors", join(f.root, "mirrors")], { env });
  try {
    assert.equal(r.code, 0, r.stderr + r.stdout);
    const key = JSON.parse(readFileSync(join(out, "key.json"), "utf8"));
    assert.deepEqual(Object.values(key).map((k) => k.arm).sort(), ["cross-examine", "cross-examine@HEAD"]);
    const files = readdirSync(join(out, "runs"));
    assert.equal(files.filter((n) => n.includes("-cross-examine_HEAD-")).length, 1, files.join(" "));
    for (const k of Object.values(key)) assert.equal(JSON.parse(readFileSync(join(out, k.result), "utf8")).armLabel, k.arm);
    assert.deepEqual(summarize([out]).map((x) => x.arm), ["cross-examine", "cross-examine@HEAD"]);
    const dup = run("node", [join(REVIEW, "run.mjs"), "--runtime", "pi", "--case-file", f.caseFile, "--arms", "own,own", "--out", join(f.root, "dup"), "--mirrors", join(f.root, "mirrors")], { env });
    assert.equal(dup.code, 2, dup.stderr);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});
