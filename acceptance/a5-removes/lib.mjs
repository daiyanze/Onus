// Shared by the checks of a5-removes: a temporary git repository with test
// files in `old/` and outside it, driven through the CLI only. A step that
// needs only what the command did before this sprint ends as a fixture error
// (exit 2); what `--removes` adds ends as "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const broken = (message) => { throw new Fixture(message); };

export const SPRINT = "s1";
export const IN = "old/test/a.test.sh";
export const OUT = "test/b.test.sh";
export const TAMPER = 2;

/**
 * A repository on the branch `work`: test files in old/ and outside it, and
 * the sprint `s1` (one check: app.txt says hello) locked with `lockArgs`
 * after `--no-tests`, in a plan commit that holds acceptance/ alone. Then the
 * work commit, which makes the check pass and deletes nothing.
 */
export function repo(...lockArgs) {
  const root = mkdtempSync(join(tmpdir(), "onus-a5-"));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    return { code: r.status, out, said: out.trim().split("\n").filter(Boolean).slice(-3).join(" | ") };
  };
  const verify = () => onus("verify", SPRINT);
  /** Delete tracked paths in a commit of their own. */
  const remove = (...paths) => { git("rm", "-rq", "--", ...paths); git("commit", "-q", "-m", `remove ${paths.join(" ")}`); };
  const lockPath = join(root, "acceptance", SPRINT, "LOCK.json");
  const evidence = () => { const p = join(root, "evidence", `${SPRINT}.md`); return existsSync(p) ? readFileSync(p, "utf8") : ""; };

  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  put(IN, "echo a\n");
  put("old/part.txt", "the part that goes away\n");
  put(OUT, "echo b\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  // The fixture's request says nothing of the paths, so the evidence can name them only from the lock.
  put(`acceptance/${SPRINT}/REQUEST.md`, "Make app.txt say hello.\n");
  put(`acceptance/${SPRINT}/1-hello.sh`, 'grep -q hello app.txt && echo "app.txt says hello"\n');
  const locked = onus("lock", SPRINT, "--no-tests", ...lockArgs);
  if (locked.code !== 0) (lockArgs.length ? fail : broken)(`onus lock ${SPRINT} --no-tests ${lockArgs.join(" ")} gave exit ${locked.code}: ${locked.said}`);
  commit(`plan: ${SPRINT}`, "acceptance");
  put("app.txt", "hello\n");
  commit("work");
  return { root, git, put, commit, onus, verify, remove, lockPath, evidence };
}

export const shown = (r) => `exit ${r.code} ("${r.said}")`;

/** A result the command gave before this sprint too, and must still give. */
export function held(r, code, what) {
  if (r.code !== code) broken(`${what}: this held before the work and must stay true; wanted exit ${code}, got ${shown(r)}`);
}

/** The new result. */
export function want(r, code, what) {
  if (r.code !== code) fail(`${what}: wanted exit ${code}, got ${shown(r)}`);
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
