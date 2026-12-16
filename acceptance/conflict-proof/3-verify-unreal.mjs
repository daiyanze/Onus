// onus verify with BLOCKED.md: when every locked check and the tests pass, it fails (exit 1) with a line that the conflict
// is not real (remove BLOCKED.md and finish), and the Stop hook does not let the agent stop; while a locked check fails,
// it stays blocked (exit 3); with BLOCKED.md removed, it passes.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const CLI = join(process.env.ONUS_ROOT ?? process.cwd(), "scripts", "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|ONUS_|GITHUB_)/.test(k)));
const LINE = /every (?:locked )?check[^\n]*pass[^\n]*so the conflict is not real: remove BLOCKED\.md and finish/i;
const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-cp-")));
const fail = (line) => { rmSync(root, { recursive: true, force: true }); console.log(line); process.exit(1); };
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
const commit = (m) => { git("add", "-A"); git("commit", "-q", "--allow-empty", "-m", m); };
const onus = (...args) => { const r = spawnSync(process.execPath, [CLI, ...args], { cwd: root, input: "", encoding: "utf8", env: ENV }); return { code: r.status, all: `${r.stdout}${r.stderr}` }; };
const BLOCKED = "criterion: R1 (hello) and R2 (world)\nmissing: a decision of the person on which one holds\ntried: app.txt with one line\n";

git("init", "-q", "-b", "main");
for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"]]) git("config", k, v);
put("app.txt", "nothing yet\n");
commit("base");
git("checkout", "-q", "-b", "onus/c7");
put("acceptance/c7/REQUEST.md", "say hello and world\n");
put("acceptance/c7/1-hello.sh", 'grep -q hello app.txt && echo "app.txt says hello"\n');
put("acceptance/c7/2-world.sh", 'grep -q world app.txt && echo "app.txt says world"\n');
const l = onus("lock", "c7", "--no-tests");
if (l.code !== 0) fail(`lock failed (exit ${l.code}): ${l.all}`);
commit("plan: c7");

// a locked check fails: the block is accepted
put("app.txt", "hello\n");
commit("work 1");
put("acceptance/c7/BLOCKED.md", BLOCKED);
let v = onus("verify", "c7");
if (v.code !== 3) fail(`verify with BLOCKED.md and a failing check: exit ${v.code}, expected 3 (blocked)\n${v.all}`);

// every check passes: the conflict is not real
put("app.txt", "hello world\n");
commit("work 2");
v = onus("verify", "c7");
if (v.code !== 1 || !LINE.test(v.all)) fail(`verify with BLOCKED.md and every check passing: exit ${v.code}, expected 1 and a line "every check passes, so the conflict is not real: remove BLOCKED.md and finish"\n${v.all}`);
v = onus("verify", "c7");
if (v.code !== 1) fail(`verify again on the same work with BLOCKED.md: exit ${v.code}, expected 1\n${v.all}`);
const h = onus("verify", "--hook");
if (h.code !== 2 || !LINE.test(h.all)) fail(`the Stop hook with BLOCKED.md and every check passing: exit ${h.code}, expected 2 and the line that the conflict is not real\n${h.all}`);

// BLOCKED.md removed: pass
rmSync(join(root, "acceptance/c7/BLOCKED.md"));
v = onus("verify", "c7");
if (v.code !== 0) fail(`verify with BLOCKED.md removed and every check passing: exit ${v.code}, expected 0\n${v.all}`);
rmSync(root, { recursive: true, force: true });
console.log("onus verify fails with BLOCKED.md while every check passes: the conflict is not real; a block holds only while a check fails.");
