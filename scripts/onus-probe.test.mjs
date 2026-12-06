// `onus ci --setup "<command>"`: the setup in each clean copy (scripts/onus-probe.mjs). Each rule here has its test.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { lock, verify } from "./onus.mjs";
import { ci } from "./onus-more.mjs";
import { inCopy, setupFault } from "./onus-probe.mjs";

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

test("setup: runs in the copy, with ONUS_ROOT set to the repository", () => {
  const f = fixture();
  try {
    const r = inCopy(f.root, "HEAD", { setup: 'printf "%s|%s" "$PWD" "$ONUS_ROOT" > seen.txt' }, (dir) => ({ dir, real: realpathSync(dir), seen: readFileSync(join(dir, "seen.txt"), "utf8") }));
    const [pwd, root] = r.value.seen.split("|");
    assert.equal(pwd, r.value.real);
    assert.notEqual(pwd, f.root);
    assert.equal(root, f.root);
    assert.equal(existsSync(r.value.dir), false, "the copy is removed at the end");
  } finally { f.done(); }
});

test("setup: a setup that fails names the copy, and the body does not run", () => {
  const f = fixture();
  try {
    let ran = false;
    const r = inCopy(f.root, "HEAD", { setup: "echo broken; exit 3" }, () => { ran = true; });
    assert.equal(ran, false);
    assert.match(r.setup, /^the setup failed in the copy \/.*onus-plan-\S+ \(exit 3\): broken$/);
  } finally { f.done(); }
});

test("ci --setup: the setup runs in the copy of the plan commit, before its checks", () => {
  const f = honest();
  const log = join(f.root, "..", `${f.root.split("/").pop()}.log`);
  try {
    const r = ci(f.root, { base: "main", setup: `echo setup >> "${log}"`, say: quiet });
    assert.equal(r.result, "pass");
    assert.deepEqual(readFileSync(log, "utf8").split("\n").filter(Boolean), ["setup"]);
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
