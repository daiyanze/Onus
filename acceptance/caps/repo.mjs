// Helper for the checks of caps: a git repository in a temp folder, a locked sprint, the onus command line of this checkout, and the Stop hook.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const CLI = join(process.env.ONUS_ROOT ?? process.cwd(), "scripts", "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|ONUS_|GITHUB_)/.test(k)));
/** An ISO date `minutes` before now. */
export const ago = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString().replace(/\.\d+Z$/, "Z");

/** fn(repo) with a repository that has app.txt on main and is on `branch`; the folder goes after. */
export function withRepo(branch, fn) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-caps-")));
  const git = (args, env = {}) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: { ...ENV, ...env }, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const get = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  const commit = (message, date = null) => { git(["add", "-A"]); git(["commit", "-q", "--allow-empty", "-m", message], date ? { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : {}); return git(["rev-parse", "HEAD"]); };
  const onus = (args, { input = "" } = {}) => { const r = spawnSync(process.execPath, [CLI, ...args], { cwd: root, input, encoding: "utf8", env: ENV }); return { code: r.status, out: r.stdout, err: r.stderr }; };
  git(["init", "-q", "-b", "main"]);
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"]]) git(["config", k, v]);
  put("app.txt", "nothing yet\n");
  commit("base");
  if (branch !== "main") git(["checkout", "-q", "-b", branch]);
  try { return fn({ root, git, put, get, commit, onus }); } finally { rmSync(root, { recursive: true, force: true }); }
}

/** Sprint `name` with two checks (app.txt says hello; app.txt says world), locked with `flags` and no tests. Not committed. */
export function lockSprint(r, name, flags = []) {
  r.put(`acceptance/${name}/REQUEST.md`, "say hello world\n");
  r.put(`acceptance/${name}/1-hello.sh`, 'grep -q hello app.txt && echo "app.txt says hello"\n');
  r.put(`acceptance/${name}/2-world.sh`, 'grep -q world app.txt && echo "app.txt says world"\n');
  const l = r.onus(["lock", name, "--no-tests", ...flags]);
  if (l.code !== 0) fail(`lock ${name} ${flags.join(" ")} failed (exit ${l.code}): ${l.out}${l.err}`);
}

/** The Stop hook (onus verify --hook) with a transcript of `entries` (JSON lines). */
export function hook(r, entries = []) {
  const transcript = join(r.root, ".git", "transcript.jsonl");
  writeFileSync(transcript, entries.map((e) => `${JSON.stringify(e)}\n`).join(""));
  return r.onus(["verify", "--hook"], { input: JSON.stringify({ session_id: "s", hook_event_name: "Stop", transcript_path: transcript, stop_hook_active: false, cwd: r.root }) });
}
/** An assistant entry of a transcript with its usage. */
export const said = (id, usage) => ({ type: "assistant", message: { id, role: "assistant", content: [{ type: "text", text: "working" }], usage } });

/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }
