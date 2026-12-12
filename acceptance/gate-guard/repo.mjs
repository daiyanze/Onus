// Helper for the checks of gate-guard: a git repository in a temp folder, and the onus command line of this checkout.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const CLI = join(process.env.ONUS_ROOT ?? process.cwd(), "scripts", "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|ONUS_|GITHUB_)/.test(k)));

/** fn(repo) with a repository that has app.txt on main and is on `branch`; the folder goes after. */
export function withRepo(branch, fn) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-gg-")));
  const git = (args, env = {}) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: { ...ENV, ...env }, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, date = null) => { git(["add", "-A"]); git(["commit", "-q", "--allow-empty", "-m", message], date ? { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : {}); return git(["rev-parse", "HEAD"]); };
  const onus = (args, { input = "", env = {}, cwd = root } = {}) => { const r = spawnSync(process.execPath, [CLI, ...args], { cwd, input, encoding: "utf8", env: { ...ENV, ...env } }); return { code: r.status, out: r.stdout, err: r.stderr }; };
  git(["init", "-q", "-b", "main"]);
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"]]) git(["config", k, v]);
  put("app.txt", "nothing yet\n");
  commit("base", "2026-01-01T10:00:00Z");
  if (branch !== "main") git(["checkout", "-q", "-b", branch]);
  try { return fn({ root, git, put, commit, onus }); } finally { rmSync(root, { recursive: true, force: true }); }
}

/** Sprint `name` with one check (app.txt says hello), locked with no tests. Not committed. */
export function lockSprint(r, name) {
  r.put(`acceptance/${name}/REQUEST.md`, "say hello\n");
  r.put(`acceptance/${name}/1-hello.sh`, 'grep -q hello app.txt && echo "app.txt says hello"\n');
  const l = r.onus(["lock", name, "--no-tests"]);
  if (l.code !== 0) throw new Error(`lock failed: ${l.out}${l.err}`);
}

/** The hook input of a tool call. */
export const call = (root, tool, input) => JSON.stringify({ session_id: "s", hook_event_name: "PreToolUse", cwd: root, tool_name: tool, tool_input: input });

/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }
