// Shared by the checks of g2-examine: fixture repositories in a temporary folder, driven through the CLI only
// (`onus lock`, `onus verify`, and the examine step `onus examine <sprint> --base <ref>`, the command that this
// sprint adds). The examiner of a fixture is a shell script (no model, no network): ONUS_EXAMINER is
// `sh <path of that script>`. It keeps $ONUS_PROMPT and a count of its starts outside the repository.
// A step that is not the thing under test throws a fixture error (exit 2).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CLI = join(ROOT, "scripts", "onus.mjs");
// No git variables, no ONUS_ variables of an outer run, no node:test context of an outer test run.
export const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_") && !k.startsWith("NODE_TEST")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** A temporary folder (its real path), removed when the check ends. */
export function tmp() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-g2-")));
  dirs.push(dir);
  return dir;
}

/** A fixture check (`.sh`, level surface) that fails until `file` holds the word `word`. */
export const shCheck = (word, file = "app.txt") =>
  `#!/bin/sh\n# level: surface\ngrep -qw ${word} ${file} && echo "${file} says ${word}"\n`;

/** The text of a workflow file of the skill, and the lines of its part `## <part>`. */
export const workflow = (name) => readFileSync(join(ROOT, "skills", "onus", "workflows", `${name}.md`), "utf8");
export const part = (text, name) => {
  const all = text.split("\n");
  const i = all.findIndex((l) => l.trim() === `## ${name}`);
  if (i < 0) return [];
  const end = all.findIndex((l, j) => j > i && l.startsWith("## "));
  return all.slice(i + 1, end < 0 ? all.length : end);
};
/** The numbered steps of a part: each step with its continued lines, as one string. */
export const steps = (lines) => {
  const out = [];
  for (const l of lines) {
    if (/^\d+\.\s/.test(l)) out.push(l);
    else if (out.length && /^\s+\S/.test(l)) out[out.length - 1] += ` ${l.trim()}`;
  }
  return out;
};

/** A repository with one commit on `main` (app.txt says "nothing"), and the branch `sprint/g` checked out. */
export function repo() {
  const root = tmp();
  const sh = (cmd, args, env = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env: { ...ENV, ...env }, timeout: 60_000 });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  const remove = (file) => rmSync(join(root, file), { force: true });
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (args, env = {}) => {
    const r = sh("node", [CLI, ...args], env);
    const out = r.stdout ?? "", err = r.stderr ?? "";
    return { code: r.status, out, err, all: `${out}\n${err}`.trim() };
  };
  const lockOf = (sprint) => JSON.parse(read(`acceptance/${sprint}/LOCK.json`) ?? "null");
  /** The files of evidence/, as { path: text }. */
  const evidence = () => {
    const dir = join(root, "evidence");
    if (!existsSync(dir)) return {};
    return Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile())
      .map((d) => join(d.parentPath ?? d.path, d.name)).map((p) => [p.slice(dir.length + 1), readFileSync(p, "utf8")]));
  };

  /**
   * One request of the sprint branch: REQUEST.md and the check 1-<word>.sh (fails until `file` holds `word`),
   * `onus lock`, the plan commit, the work (`file` holds `word`), `onus verify --base <base>`, and the evidence
   * commit. Each step must pass.
   */
  const request = (sprint, word, file, base = "main") => {
    put(`acceptance/${sprint}/REQUEST.md`, `Request ${sprint}: ${file} says ${word}.\n`);
    put(`acceptance/${sprint}/1-${word}.sh`, shCheck(word, file));
    const l = onus(["lock", sprint, "--no-tests"]);
    if (l.code !== 0) fixture(`onus lock ${sprint} gave exit ${l.code}: ${l.all}`);
    commit(`plan: ${sprint}`, "acceptance");
    put(file, `${word}\n`);
    commit(`work: ${sprint}`);
    const v = onus(["verify", sprint, "--base", base]);
    if (v.code !== 0) fixture(`onus verify ${sprint} --base ${base} after the work gave exit ${v.code}: ${v.all}`);
    commit(`evidence: ${sprint}`);
  };

  /**
   * The examine step on the diff from `base` to HEAD, with ONUS_EXAMINER set to a shell script whose body is
   * `body` (it runs at the top of the repository). Returns the run of `onus examine`, the prompt the examiner got
   * ($ONUS_PROMPT, or null when it did not start), the number of its starts, the command, and the evidence files
   * just after the run.
   */
  const examine = (sprint, base, body = "") => {
    const box = tmp();
    const script = join(box, "examiner.sh");
    writeFileSync(script, `#!/bin/sh\nprintf '%s' "$ONUS_PROMPT" > "${box}/prompt.txt"\necho started >> "${box}/starts"\ncd "$(git rev-parse --show-toplevel)" || exit 9\n${body}\nexit 0\n`);
    const command = `sh ${script}`;
    const r = onus(["examine", sprint, "--base", base], { ONUS_EXAMINER: command });
    const prompt = existsSync(join(box, "prompt.txt")) ? readFileSync(join(box, "prompt.txt"), "utf8") : null;
    const starts = existsSync(join(box, "starts")) ? readFileSync(join(box, "starts"), "utf8").trim().split("\n").length : 0;
    return { ...r, prompt, starts, command, evidence: evidence() };
  };

  /**
   * Step 4 of the workflow, for the check files of `sprint` that are not in the lock after the examine run:
   * `onus lock <sprint> --add <file>`; a refused file is removed. Then acceptance/<sprint>/ is committed.
   * Returns the files that were refused.
   */
  const addNew = (sprint) => {
    const dir = join(root, "acceptance", sprint);
    const locked = lockOf(sprint)?.files ?? {};
    const refused = [];
    for (const f of readdirSync(dir).filter((x) => /^\d+-/.test(x) && !locked[x]).sort()) {
      const a = onus(["lock", sprint, "--add", f]);
      if (a.code !== 0) { refused.push(f); remove(`acceptance/${sprint}/${f}`); }
    }
    if (git("status", "--porcelain", "--", `acceptance/${sprint}`)) commit(`examine: ${sprint}`, `acceptance/${sprint}`);
    return refused;
  };

  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing\n");
  commit("base");
  git("checkout", "-q", "-b", "sprint/g");
  return { root, git, put, read, remove, commit, onus, lockOf, evidence, request, examine, addNew };
}

/** The body of an examiner script that writes the check `acceptance/<sprint>/<file>` (fails until app.txt says `word`). */
export const writes = (sprint, file, word) => `mkdir -p acceptance/${sprint}\ncat > acceptance/${sprint}/${file} <<'EOF'\n${shCheck(word)}EOF\n`;

/** Fails when the examine run did not start the examiner one time with a prompt. */
export function wantStarted(e, what) {
  if (e.code !== 0) fail(`onus examine (${what}) with ONUS_EXAMINER set gave exit ${e.code}, wanted 0: ${e.all.split("\n").slice(0, 3).join(" | ")}`);
  if (e.starts !== 1) fail(`onus examine (${what}) started the ONUS_EXAMINER command ${e.starts} times, wanted 1`);
  if (!e.prompt || !e.prompt.trim()) fail(`onus examine (${what}) started the examiner with no prompt in $ONUS_PROMPT`);
}

/** Run a check: one line on stdout when it proved something, else what is missing. */
export function check(body) {
  try {
    console.log(body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}
