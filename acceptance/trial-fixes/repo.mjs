// Helper for the checks of trial-fixes: a git repository in a temp folder, the onus command line of this checkout, and fail().
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const CLI = join(process.env.ONUS_ROOT ?? process.cwd(), "scripts", "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|ONUS_|GITHUB_)/.test(k)));
/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }

/** fn(repo) with a repository that has app.txt on main; the folder goes after. */
export function withRepo(fn) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-tf-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "--allow-empty", "-m", message); return git("rev-parse", "HEAD"); };
  const onus = (...args) => { const r = spawnSync(process.execPath, [CLI, ...args], { cwd: root, input: "", encoding: "utf8", env: ENV }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };
  git("init", "-q", "-b", "main");
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"]]) git("config", k, v);
  put("app.txt", "nothing yet\n");
  commit("base");
  try { return fn({ root, git, put, commit, onus }); } finally { rmSync(root, { recursive: true, force: true }); }
}

/** Sprint `name` on the current branch: one check (app.txt says `word`), locked with no tests. Not committed. */
export function lockSprint(r, name, word) {
  r.put(`acceptance/${name}/REQUEST.md`, `app.txt says ${word}\n`);
  r.put(`acceptance/${name}/1-word.sh`, `grep -q ${word} app.txt && echo "app.txt says ${word}"\n`);
  const l = r.onus("lock", name, "--no-tests");
  if (l.code !== 0) fail(`lock ${name} failed (exit ${l.code}): ${l.out}`);
}
