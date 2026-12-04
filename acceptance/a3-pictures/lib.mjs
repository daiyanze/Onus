// Shared by the checks of a3-pictures: a temporary git repository, driven
// through the CLI only. Steps that need only what the command does before
// this sprint (`lock`, the exit code of `verify`, the evidence file) end as a
// fixture error; the pictures folder and its lines in the evidence are the
// thing under test.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
const CLI = join(ROOT, "scripts", "onus.mjs");
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** The bytes each fixture check saves as its picture. */
export const BYTES = "not a real png";
const SAVE = `printf '${BYTES}' > "$ONUS_PICTURES/shot.png"\n`;
/** Fails at the lock (app.txt has no hello yet); with the work it saves a picture, prints a line and exits 0. */
export const SHOT = `grep -q hello app.txt || { echo "app.txt has no hello"; exit 1; }\n${SAVE}echo "saved a picture"\n`;
/** Saves a picture, prints a line, exits non-zero. */
export const SHOT_EXIT_1 = `${SAVE}echo "saved a picture, and the page is wrong"\nexit 1\n`;
/** Fails at the lock with no output; with the work it saves a picture, prints nothing, exits 0. */
export const SHOT_SILENT = `grep -q hello app.txt || exit 1\n${SAVE}exit 0\n`;

/** A repository with one commit on `main` (app.txt: "nothing yet"), and the branch `work` checked out. */
export function repo() {
  const root = mkdtempSync(join(tmpdir(), "onus-a3-"));
  dirs.push(root);
  // Until `onus verify` gives a check its own folder, $ONUS_PICTURES is a folder that does not exist: a fixture check can write nowhere else.
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_"))), ONUS_PICTURES: join(root, ".git", "no-pictures-folder") };
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trimEnd();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    const out = (r.stdout ?? "").trimEnd().split("\n");
    return { code: r.status, last: out[out.length - 1], err: (r.stderr ?? "").trim().split("\n").slice(-3).join(" | ") };
  };
  /** The request, the checks ({ name: text }) and the lock, in the plan commit with acceptance/ alone. */
  const plan = (sprint, checks) => {
    put(`acceptance/${sprint}/REQUEST.md`, `Sprint ${sprint}.\n`);
    for (const [name, text] of Object.entries(checks)) put(`acceptance/${sprint}/${name}`, text);
    const r = onus("lock", sprint);
    if (r.code !== 0) throw new Fixture(`onus lock ${sprint} gave exit ${r.code}: ${r.err}`);
    commit(`plan: ${sprint}`, "acceptance");
  };
  /** `onus verify <sprint>` with the exit code it gives today too. */
  const verify = (sprint, code) => {
    const r = onus("verify", sprint);
    if (r.code !== code) throw new Fixture(`onus verify ${sprint} gave exit ${r.code}, not ${code}: "${r.last}" ${r.err}`);
    if (!existsSync(join(root, "evidence", `${sprint}.md`))) throw new Fixture(`onus verify ${sprint} wrote no evidence/${sprint}.md`);
    return readFileSync(join(root, "evidence", `${sprint}.md`), "utf8");
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, commit, onus, plan, verify };
}

const walk = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])) : []);
const slash = (p) => p.split(sep).join("/");

/** The heading line of a check in the evidence, and the lines under it up to the next `### ` or `## ` heading. */
export function section(text, file) {
  const all = text.split("\n");
  const start = all.findIndex((l) => l.startsWith(`### ${file}:`));
  if (start < 0) throw new Fixture(`the evidence has no heading "### ${file}: ..."`);
  const rest = all.slice(start + 1);
  const end = rest.findIndex((l) => /^##{1,2} /.test(l));
  return { heading: all[start], body: (end < 0 ? rest : rest.slice(0, end)).join("\n") };
}

/** The targets of the Markdown images and links in `text` whose path ends in shot.png. */
export function shots(text) {
  const out = [];
  for (const m of text.matchAll(/\]\(\s*(<[^>\n]+>|[^)\s]+)/g)) {
    let target = m[1].replace(/^<|>$/g, "");
    try { target = decodeURI(target); } catch { /* as written */ }
    if (target.endsWith("shot.png")) out.push(target);
  }
  return out;
}

/** The files named shot.png under evidence/<sprint>/ that hold the bytes the check wrote, as paths from the root. */
export function saved(root, sprint) {
  return walk(join(root, "evidence", sprint)).filter((f) => f.endsWith(`${sep}shot.png`) && readFileSync(f, "utf8") === BYTES).map((f) => slash(relative(root, f)));
}

/** The picture of one check is in evidence/<sprint>/<check name>/: the name of the check file, with or without its extension. */
export function wantSaved(root, sprint, file) {
  const names = [file, file.replace(/\.[^.]+$/, "")].map((n) => `evidence/${sprint}/${n}/shot.png`);
  const found = saved(root, sprint);
  const hit = found.find((f) => names.includes(f));
  if (!hit) fail(`${file} wrote shot.png to $ONUS_PICTURES, and no ${names[0]} (or ${names[1]}) holds those bytes after onus verify; found: ${found.join(", ") || "no shot.png under evidence/" + sprint + "/"}`);
  return hit;
}

/** The evidence lists the picture under its check, with a path relative to the evidence file that leads to the saved file. */
export function wantListed(root, sprint, file, text, at) {
  const { body } = section(text, file);
  const targets = shots(body);
  if (!targets.length) fail(`evidence/${sprint}.md has no Markdown image or link to shot.png under "### ${file}: ..."`);
  const ok = targets.some((t) => !/^[a-z]+:|^\//i.test(t) && slash(relative(root, resolve(root, "evidence", t))) === at);
  if (!ok) fail(`under "### ${file}: ...", the path ${targets.join(", ")} does not lead from evidence/${sprint}.md to ${at}`);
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
