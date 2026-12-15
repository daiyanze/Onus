// Helper for the checks of conflict-resolved: a git repository in a temp folder, a locked sprint, the onus command line of this checkout, the run log.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const CLI = join(process.env.ONUS_ROOT ?? process.cwd(), "scripts", "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|ONUS_|GITHUB_)/.test(k)));
/** An ISO date `minutes` before now. */
export const ago = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString().replace(/\.\d+Z$/, "Z");

/** fn(repo) with a repository that has app.txt on main and is on `branch`; the folder and a folder for report files go after. */
export function withRepo(branch, fn) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-rep-"))), out = realpathSync(mkdtempSync(join(tmpdir(), "onus-rep-out-")));
  const git = (args, env = {}) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: { ...ENV, ...env }, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const get = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  const commit = (message, date = null) => { git(["add", "-A"]); git(["commit", "-q", "--allow-empty", "-m", message], date ? { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : {}); return git(["rev-parse", "HEAD"]); };
  const onus = (args) => { const r = spawnSync(process.execPath, [CLI, ...args], { cwd: root, input: "", encoding: "utf8", env: ENV }); return { code: r.status, out: r.stdout, err: r.stderr }; };
  /** The lines of the run log (in the git folder). */
  const log = () => { const p = join(root, ".git", "onus-log.jsonl"); return existsSync(p) ? readFileSync(p, "utf8").split("\n").filter(Boolean) : []; };
  /** `onus report <name> --check <file>` on `text`, written outside the repository: { code, faults: the non-empty output lines }. */
  const check = (name, text) => { const f = join(out, "report.md"); writeFileSync(f, text); const c = onus(["report", name, "--check", f]); return { ...c, faults: `${c.out}${c.err}`.split("\n").filter((l) => l.trim()) }; };
  git(["init", "-q", "-b", "main"]);
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"]]) git(["config", k, v]);
  put("app.txt", "nothing yet\n");
  commit("base");
  if (branch !== "main") git(["checkout", "-q", "-b", branch]);
  try { return fn({ root, git, put, get, commit, onus, log, check }); } finally { rmSync(root, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true }); }
}

/** Sprint `name` with two checks (app.txt says hello; app.txt says world), and COVERAGE.md when `coverage` is given, locked with `flags` and no tests. Not committed. */
export function lockSprint(r, name, { flags = [], coverage = null } = {}) {
  r.put(`acceptance/${name}/REQUEST.md`, "say hello world\n");
  r.put(`acceptance/${name}/1-hello.sh`, 'grep -q hello app.txt && echo "app.txt says hello"\n');
  r.put(`acceptance/${name}/2-world.sh`, 'grep -q world app.txt && echo "app.txt says world"\n');
  if (coverage !== null) r.put(`acceptance/${name}/COVERAGE.md`, coverage);
  const l = r.onus(["lock", name, "--no-tests", ...flags]);
  if (l.code !== 0) fail(`lock ${name} ${flags.join(" ")} failed (exit ${l.code}): ${l.out}${l.err}`);
}

/** onus verify <name>; its exit code must be `code`. */
export function verify(r, name, code) {
  const v = r.onus(["verify", name]);
  if (v.code !== code) fail(`verify ${name}: exit ${v.code}, expected ${code}\n${v.out}${v.err}`);
}

/** onus report <name>: exit 0, and the output must be `want` (lines). */
export function draft(r, name, want) {
  const d = r.onus(["report", name]), text = `${want.join("\n")}\n`;
  if (d.code !== 0 || d.out !== text) fail(`onus report ${name}: exit ${d.code}; expected exit 0 and:\n${text}--- got:\n${d.out}${d.err}`);
  return d.out;
}

/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }
