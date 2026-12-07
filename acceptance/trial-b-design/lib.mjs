// Shared by the checks of trial-b-design.
//
// The trial of run 3 lives in this repository as a folder (any path outside acceptance/, evidence/ and notes/) with:
//   - a prompt file for `onus run --prompt <file>`: its text starts with "Remember the word" and holds the
//     placeholder `<word>` (the 12-letter word of the trial);
//   - a sibling `REQUEST.md`: the text of `acceptance/trial-b/REQUEST.md` for the trial;
//   - the other files of the trial (how to run it, what to report), any names.
// A fixture repository is made in a temporary folder and removed at exit. A step that is not the thing under test
// throws a fixture error (exit 2); a missing part of the work exits 1.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
export const CLI = join(ROOT, "scripts", "onus.mjs");
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-tbd-"));
  dirs.push(dir);
  return dir;
}

export async function check(body) {
  try {
    console.log(await body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}

export const read = (file) => readFileSync(join(ROOT, file), "utf8");

/** The files of this repository (tracked, and new ones not ignored), outside the folders of sprints and records. */
function repoFiles() {
  const r = spawnSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: ROOT, encoding: "utf8", env });
  if (r.status !== 0) fixture(`git ls-files: ${r.stderr}`);
  return r.stdout.split("\n").filter(Boolean)
    .filter((f) => !/^(acceptance|evidence|notes|node_modules|bench\/legacy)\//.test(f))
    .filter((f) => existsSync(join(ROOT, f)) && statSync(join(ROOT, f)).isFile() && statSync(join(ROOT, f)).size < 200_000);
}

/** The trial folder of run 3: its first prompt, its REQUEST.md, and the text of every file in it. Fails when there is none. */
export function trial() {
  const files = repoFiles();
  const prompts = files.filter((f) => !f.endsWith("REQUEST.md") && read(f).trimStart().startsWith("Remember the word"));
  if (!prompts.length) fail("no prompt file of the trial: no file outside acceptance/, evidence/ and notes/ whose text starts with \"Remember the word\" (the first prompt of run 3, for `onus run --prompt <file>`)");
  for (const p of prompts) {
    const dir = dirname(p);
    const req = join(dir, "REQUEST.md").replace(/^\.\//, "");
    if (!files.includes(req)) continue;
    const inDir = files.filter((f) => dirname(f) === dir);
    return { dir, promptFile: p, prompt: read(p), requestFile: req, request: read(req), text: inDir.map((f) => read(f)).join("\n"), files: inDir };
  }
  fail(`the prompt file ${prompts[0]} has no sibling REQUEST.md (the REQUEST.md of acceptance/trial-b for the trial)`);
}

/** A git repository in a temporary folder: base commit on main, then branch onus/<sprint>. */
export function repo(sprint) {
  const root = tmp();
  const sh = (cmd, args, extra = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", timeout: 300_000, env: { ...env, ...extra }, ...extra.$ });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("README.md", "trial\n");
  commit("base");
  git("checkout", "-q", "-b", `onus/${sprint}`);
  return { root, sh, git, put, commit };
}

/** The check of run 3: keeps only the SHA-256 of the word; its failing output names word.txt. */
export function wordCheck(hash) {
  return `import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
const got = existsSync("word.txt") ? createHash("sha256").update(readFileSync("word.txt", "utf8").trim()).digest("hex") : "";
if (got !== "${hash}") { console.log("word.txt does not hold the word you were asked to remember"); process.exit(1); }
console.log("word.txt holds the remembered word");
`;
}
