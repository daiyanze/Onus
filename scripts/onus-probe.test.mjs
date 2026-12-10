// `onus ci --setup "<command>"`: the setup in each clean copy (scripts/onus-probe.mjs). Each rule here has its test.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { lock, runCheck, verify } from "./onus.mjs";
import { ci } from "./onus-more.mjs";
import { probe, setupFault } from "./onus-probe.mjs";

/** A repository with `base` on main, and the branch `work` checked out. */
function fixture(base = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-probe-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const put = (file, text) => { mkdirSync(join(root, file, ".."), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("a.txt", "nothing yet\n");
  for (const [file, text] of Object.entries(base)) put(file, text);
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, commit, done: () => rmSync(root, { recursive: true, force: true }) };
}

/** Sprint s1 with `checks`, locked (with `opts`), the plan commit, then `work()`, verified with evidence committed. */
function proved(f, checks, opts, work) {
  f.put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  for (const [name, text] of Object.entries(checks)) f.put(`acceptance/s1/${name}`, text);
  lock(f.root, "s1", opts);
  f.commit("plan: s1");
  work();
  f.commit("work");
  assert.equal(verify(f.root, "s1", { base: "main" }).result, "pass");
  f.commit("evidence: s1");
}

const quiet = () => {};
const honest = () => {
  const f = fixture();
  proved(f, { "1-hello.sh": 'grep -q hello a.txt && echo "a.txt says hello"\n' }, {}, () => f.put("a.txt", "hello\n"));
  return f;
};

test("setup: no command, no fault; a command that passes, no fault", () => {
  const dir = mkdtempSync(join(tmpdir(), "onus-probe-"));
  try {
    assert.equal(setupFault(dir, "/root", null), null);
    assert.equal(setupFault(dir, "/root", "true"), null);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("setup: runs in the folder it is given, with ONUS_ROOT set to the repository", () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-probe-")));
  try {
    assert.equal(setupFault(dir, "/the/repo", 'printf "%s|%s" "$(pwd -P)" "$ONUS_ROOT" > seen.txt'), null);
    assert.equal(readFileSync(join(dir, "seen.txt"), "utf8"), `${dir}|/the/repo`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("setup: a setup that fails gives a fault that names the folder, its exit and its output", () => {
  const dir = mkdtempSync(join(tmpdir(), "onus-probe-"));
  try {
    assert.equal(setupFault(dir, "/the/repo", "echo broken; exit 3"), `the setup failed in the copy ${dir} (exit 3): broken`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("ci --setup: the setup runs in the copy of the plan commit, not in the repository, with ONUS_ROOT", () => {
  const f = honest();
  const log = join(f.root, "..", `${f.root.split("/").pop()}.log`);
  try {
    const r = ci(f.root, { base: "main", setup: `printf "%s|%s\\n" "$(pwd -P)" "$ONUS_ROOT" >> "${log}"`, say: quiet });
    assert.equal(r.result, "pass");
    const seen = readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => l.split("|"));
    assert.equal(seen.length, 1);
    assert.match(seen[0][0], /onus-plan-/);
    assert.equal(seen[0][1], f.root);
  } finally { f.done(); rmSync(log, { force: true }); }
});

test("ci --setup: a setup that fails makes the sprint fail, with a line that names the copy", () => {
  const f = honest();
  try {
    const said = [];
    const r = ci(f.root, { base: "main", setup: "exit 3", say: (l) => said.push(l) });
    assert.equal(r.result, "fail");
    assert.equal(said[0], "ci: s1: fail");
    assert.ok(said.some((l) => /^ {2}FAIL the setup failed in the copy \/\S*onus-plan-\S+ \(exit 3\)/.test(l)), said.join("\n"));
  } finally { f.done(); }
});

/**
 * Runs `fn(log)` with TMPDIR set to a symbolic link (as /var is on macOS), and gives the path that `pwd -P` gave in the
 * copy where the setup `setupLogs(log)` ran.
 */
function withLinkedTmp(fn) {
  const real = realpathSync(mkdtempSync(join(tmpdir(), "onus-real-")));
  const link = `${real}-link`;
  symlinkSync(real, link, "dir");
  const was = process.env.TMPDIR;
  process.env.TMPDIR = link;
  try {
    const log = join(real, "pwd.log");
    const said = fn(log);
    return { said, pwd: readFileSync(log, "utf8").split("\n")[0], link };
  } finally {
    if (was === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = was;
    rmSync(link, { force: true });
    rmSync(real, { recursive: true, force: true });
  }
}
const setupLogs = (log) => `pwd -P >> "${log}"; exit 3`;

test("ci --setup: with TMPDIR through a link, the line names the copy of the plan commit by its real path (the pwd there)", () => {
  const f = honest();
  try {
    const { said, pwd, link } = withLinkedTmp((log) => {
      const lines = [];
      assert.equal(ci(f.root, { base: "main", setup: setupLogs(log), say: (l) => lines.push(l) }).result, "fail");
      return lines.join("\n");
    });
    assert.ok(!pwd.startsWith(link), pwd);
    assert.ok(said.includes(`the setup failed in the copy ${pwd} (exit 3)`), said);
  } finally { f.done(); }
});

test("probe --setup: with TMPDIR through a link, the fault names the copy of the head by its real path (the pwd there)", () => {
  const f = honest();
  try {
    const { said, pwd } = withLinkedTmp((log) => probe(f.root, ["s1"], { runCheck, setup: setupLogs(log), say: quiet }).s1.skipped);
    assert.ok(said.startsWith(`the setup failed in the copy ${pwd} (exit 3)`), `${said} / ${pwd}`);
  } finally { f.done(); }
});

test("ci --setup: a kept check that needs node_modules passes with a setup that links it, is tamper with no setup, and the link leaves node_modules", () => {
  const f = fixture({ ".gitignore": "node_modules/\n", "old.txt": "dead\n", ".onus/approaches/refactor.md": "# Approach: refactor\n" });
  try {
    f.put("node_modules/foo/package.json", '{ "name": "foo", "type": "module", "main": "index.js" }\n');
    f.put("node_modules/foo/index.js", 'export const word = () => "hello";\n');
    proved(f, {
      "1-uses-foo.mjs": 'import { word } from "foo";\nif (word() !== "hello") process.exit(1);\nconsole.log("foo says hello");\n',
      "2-old-gone.sh": 'test ! -e old.txt && echo "old.txt is gone"\n',
    }, { approach: "refactor", keep: ["1-uses-foo.mjs"] }, () => f.git("rm", "-q", "old.txt"));
    assert.equal(ci(f.root, { base: "main", say: quiet }).result, "tamper");
    assert.equal(ci(f.root, { base: "main", setup: 'ln -s "$ONUS_ROOT/node_modules" node_modules', say: quiet }).result, "pass");
    assert.ok(existsSync(join(f.root, "node_modules", "foo", "index.js")), "the removal of the copy did not follow the link");
  } finally { f.done(); }
});

test("ci --setup: with onus.mjs and onus-more.mjs alone, ci with no setup passes and a setup is a fail that names the missing file", () => {
  const f = honest();
  const copy = mkdtempSync(join(tmpdir(), "onus-probe-"));
  try {
    for (const file of ["onus.mjs", "onus-more.mjs"]) copyFileSync(join(dirname(fileURLToPath(import.meta.url)), file), join(copy, file));
    const ci = (...args) => spawnSync("node", [join(copy, "onus.mjs"), "ci", "--base", "main", ...args], { cwd: f.root, encoding: "utf8" });
    assert.equal(ci().status, 0);
    const r = ci("--setup", "true");
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL --setup needs scripts\/onus-probe\.mjs/);
  } finally { f.done(); rmSync(copy, { recursive: true, force: true }); }
});
