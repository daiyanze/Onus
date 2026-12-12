// Helper for the checks of redo-flag: a git repository in a temp folder on onus/s1, a sprint s1 with two checks, and the onus command line of this checkout.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const CLI = join(process.env.ONUS_ROOT ?? process.cwd(), "scripts", "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|ONUS_|GITHUB_)/.test(k)));
export const LOCK = "acceptance/s1/LOCK.json", CONFIRMED = "acceptance/s1/CONFIRMED.md";

/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }

/** fn(r) with a repository that has app.txt on main, is on onus/s1, and has the draft of s1 (REQUEST.md, 1-hello.sh, 2-world.sh), not locked. */
export function withRepo(fn) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-redo-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const get = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "--allow-empty", "-m", message); return git("rev-parse", "HEAD"); };
  const onus = (...args) => { const r = spawnSync(process.execPath, [CLI, ...args], { cwd: root, input: "", encoding: "utf8", env: ENV }); return { code: r.status, out: r.stdout, err: r.stderr, all: `${r.stdout}${r.stderr}` }; };
  /** onus with args; exit 0, else stop. */
  const ok = (...args) => { const r = onus(...args); if (r.code !== 0) fail(`onus ${args.join(" ")}: exit ${r.code}: ${r.all.trim()}`); return r; };
  const lockOf = () => JSON.parse(get(LOCK));
  git("init", "-q", "-b", "main");
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"]]) git("config", k, v);
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "onus/s1");
  put("acceptance/s1/REQUEST.md", "say hello world\n");
  put("acceptance/s1/1-hello.sh", '# app.txt says hello\ngrep -q hello app.txt && echo "app.txt says hello"\n');
  put("acceptance/s1/2-world.sh", '# app.txt says world\ngrep -q world app.txt && echo "app.txt says world"\n');
  try { return fn({ root, git, put, get, commit, onus, ok, lockOf }); } finally { rmSync(root, { recursive: true, force: true }); }
}
