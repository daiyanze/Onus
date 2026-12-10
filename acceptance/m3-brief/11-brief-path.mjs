// level: surface
// Finding: "What changed" of `onus brief <sprint>` shows a path with a character outside ASCII in git's quoted form
// ("\346\226\207...txt"), not the path. Revision 13, item 1, part 2: one line is `<path> +<added> -<removed>`.
// The check makes a fixture repository in a temp folder, locks, works, runs `onus verify` and `onus brief`, and
// removes the folder.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const CLI = join(resolve(process.env.ONUS_ROOT || process.cwd()), "scripts/onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-m3-path-")));
const sh = (cmd, ...a) => spawnSync(cmd, a, { cwd: root, encoding: "utf8", env });
const setup = (r, what) => { if (r.status !== 0) { console.error(`fixture error: ${what}: ${r.stderr || r.stdout}`); rmSync(root, { recursive: true, force: true }); process.exit(2); } return r; };
const put = (f, t) => { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), t); };
const commit = (m) => { setup(sh("git", "add", "-A"), "git add"); setup(sh("git", "commit", "-q", "-m", m), "git commit"); };
let code = 0;
try {
  setup(sh("git", "init", "-q", "-b", "main"), "git init");
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"]]) setup(sh("git", "config", k, v), "git config");
  put("app.txt", "nothing\n");
  commit("base");
  put("acceptance/s1/REQUEST.md", "s1\n");
  put("acceptance/s1/1-hello.mjs", '// level: surface\nimport { readFileSync } from "node:fs";\nif (!readFileSync("app.txt", "utf8").includes("hello")) process.exit(1);\nconsole.log("app.txt has hello");\n');
  setup(sh("node", CLI, "lock", "s1", "--no-tests"), "onus lock");
  commit("plan");
  put("app.txt", "hello\n");
  put("文件.txt", "x\n");
  commit("work");
  setup(sh("node", CLI, "verify", "s1"), "onus verify");
  const r = setup(sh("node", CLI, "brief", "s1"), "onus brief");
  const rows = r.stdout.split("\n");
  const want = "- 文件.txt +1 -0";
  if (!rows.includes(want)) {
    console.error(`not met: "What changed" has no line ${JSON.stringify(want)}; it shows: ${rows.filter((l) => l.includes(".txt")).map((l) => JSON.stringify(l)).join(", ")}`);
    code = 1;
  } else console.log(`The page of a request shows a changed file named 文件.txt as "${want}" in "What changed".`);
} finally { rmSync(root, { recursive: true, force: true }); }
process.exit(code);
