// Shared by the checks of a3-examine: a fixture sprint in a temporary git
// repository, driven through the CLI only, and readers for the text checks.
// Steps that need only what the command does before this sprint (`lock`,
// `lock --add` with its refusal, `verify`) end as a fixture error (exit 2);
// the two counts in the evidence are the thing under test.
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

/** A fixture check: it passes when app.txt holds the word. */
export const says = (word) => `grep -q ${word} app.txt && echo "app.txt says ${word}"\n`;

/** A repository with one commit (app.txt: "nothing yet") on the branch `work`. */
export function repo() {
  const root = mkdtempSync(join(tmpdir(), "onus-a3-"));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "--allow-empty", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    return { code: r.status, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim().split("\n").slice(-3).join(" | ") };
  };
  /** A command of today that must end with exit 0. */
  const today = (...args) => {
    const r = onus(...args);
    if (r.code !== 0) throw new Fixture(`onus ${args.join(" ")} gave exit ${r.code}, not 0: ${r.err}`);
  };
  /** A locked sprint with its work done: one check (app.txt says hello), the plan commit, then the work. */
  const sprint = (name) => {
    put(`acceptance/${name}/REQUEST.md`, "Make app.txt say hello.\n");
    put(`acceptance/${name}/1-hello.sh`, says("hello"));
    today("lock", name);
    commit(`plan: ${name}`, "acceptance");
    put("app.txt", "hello\n");
    commit("work");
  };
  /** A finding whose check passes now: `onus lock --add` refuses it (today too), and the finding is dropped. */
  const refused = (name, file, text) => {
    put(`acceptance/${name}/${file}`, text);
    const r = onus("lock", name, "--add", file);
    if (r.code === 0) throw new Fixture(`onus lock ${name} --add ${file} took a check that passes now: ${r.out}`);
    rmSync(join(root, "acceptance", name, file), { force: true });
    commit(`dropped: ${file}`, "acceptance");
  };
  /** A finding whose check fails now: `onus lock --add` takes it (today too). */
  const accepted = (name, file, text) => {
    put(`acceptance/${name}/${file}`, text);
    today("lock", name, "--add", file);
    commit(`kept: ${file}`, "acceptance");
  };
  /** `onus verify <sprint>` must pass (today too); gives the evidence up to the first heading of the results. */
  const evidence = (name) => {
    today("verify", name);
    const path = join(root, "evidence", `${name}.md`);
    if (!existsSync(path)) throw new Fixture(`onus verify ${name} wrote no evidence/${name}.md`);
    const text = readFileSync(path, "utf8");
    const at = /^## (Not passed|Passed|Project tests)\b/m.exec(text);
    if (!at) throw new Fixture(`evidence/${name}.md has none of the headings "## Not passed", "## Passed", "## Project tests"`);
    return text.slice(0, at.index);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, commit, onus, today, sprint, refused, accepted, evidence };
}

/**
 * The two counts in the top of an evidence file: a number next to the word
 * `kept` and a number next to the word `dropped`, in the lines that hold
 * those words. Both numbers before their words ("1 kept, 2 dropped") or both
 * after ("kept: 1 · dropped: 2", "kept as checks: 1, dropped: 2"). Null when
 * there is no such pair.
 */
export function counts(top) {
  const text = top.split("\n").filter((l) => /\b(kept|dropped)\b/i.test(l)).join("\n");
  const pair = (kept, dropped) => {
    const k = kept.exec(text);
    const d = dropped.exec(text);
    return k && d ? { kept: Number(k[1]), dropped: Number(d[1]) } : null;
  };
  return pair(/(\d+)\D{0,40}?\bkept\b/i, /(\d+)\D{0,40}?\bdropped\b/i) ?? pair(/\bkept\b\D{0,40}?(\d+)/i, /\bdropped\b\D{0,40}?(\d+)/i);
}

/** A file of this repository, with its count of lines. */
export function read(rel) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) fail(`${rel} is missing`);
  const text = readFileSync(path, "utf8");
  return { text, lines: text.trimEnd().split("\n") };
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
