// Shared by the checks of p3-refactor: the CLI, driven at the root or in a
// temporary git repository of a project; the parts of the shipped approach
// file; and the mark of a kept check in LOCK.json. A step that needs only
// what exists before this sprint ends as a fixture error (exit 2); what the
// work lacks ends as "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const FILE = "skills/onus/approaches/refactor.md";
export const INDEX = "skills/onus/approaches/INDEX.md";
const CLI = join(ROOT, "scripts", "onus.mjs");
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

export const short = (r) => `exit ${r.code} and "${r.text.split("\n").slice(-3).join(" | ")}"`;
export const count = (text) => text.trimEnd().split("\n").length;
export const flat = (text) => text.replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();

/** `onus <args>` in `cwd`: the exit code, and stdout and stderr as one text. */
export function onus(cwd, ...args) {
  if (!existsSync(CLI)) fixture("scripts/onus.mjs is missing");
  const r = spawnSync("node", [CLI, ...args], { cwd, encoding: "utf8", env, timeout: 60_000 });
  return { code: r.status ?? r.signal ?? "error", text: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim() };
}

/** The shipped approach file; "not met" when the work has not made it. */
export function shipped() {
  if (!existsSync(join(ROOT, FILE))) fail(`${FILE} is not there`);
  return readFileSync(join(ROOT, FILE), "utf8");
}

/** The text of the part `## <name>` of an approach file, up to the next `## ` heading. */
export function part(text, name) {
  const rows = text.split("\n");
  const i = rows.findIndex((r) => r.trim() === `## ${name}`);
  if (i < 0) fail(`${FILE} has no part \`## ${name}\``);
  let j = i + 1;
  while (j < rows.length && !rows[j].startsWith("## ")) j++;
  return rows.slice(i + 1, j).join("\n").trim();
}

/** The list items of a part (`- ` or `1. `), each with its wrapped lines, as flat text. */
export function items(text) {
  const out = [];
  for (const row of text.split("\n")) {
    if (/^\s*(-|\*|\d+[.)])\s+/.test(row)) out.push(row.replace(/^\s*(-|\*|\d+[.)])\s+/, ""));
    else if (out.length && row.trim()) out[out.length - 1] += ` ${row.trim()}`;
  }
  return out.map(flat);
}
export const sentences = (text) => flat(text).split(/(?<=[.!?])\s+/).filter(Boolean);

/** An approach file named `refactor` for a project's `.onus/approaches/`: the lock finds it there, so a check of `--keep` does not need the shipped file. */
export const LOCAL = [
  "# Approach: refactor", "", "## When", "", "The structure changes, the behaviour must not.", "",
  "## Steps", "", "1. Pin the behaviour.", "2. Move one part at a time.", "",
  "## Proof", "", "- A structure check that fails at the plan commit.", "",
  "## Do not", "", "- Do not change behaviour. The checks pin it.", "", "## Source", "", "A fixture.", "",
].join("\n");

/** A check that passes now, and one that fails until `file` is there. */
export const PASSES = 'echo "it holds"\n';
export const failsUntil = (file) => `test -f ${file} && echo "${file} is there"\n`;

/**
 * A temporary git repository of a project, removed when the check ends, with one commit, tagged `base`.
 * `files` is { path: text } of that commit; `.onus/approaches/refactor.md` is in it unless `local` is false.
 */
export function project(files = {}, { local = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), "onus-p3-"));
  dirs.push(root);
  const git = (...args) => {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env });
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", ...(paths.length ? ["--", ...paths] : [])); git("commit", "-q", "-m", message); };
  for (const args of [["init", "-q", "-b", "main"], ["config", "user.email", "t@example.com"], ["config", "user.name", "t"], ["config", "commit.gpgsign", "false"]]) git(...args);
  put("README.md", "A project.\n");
  if (local) put(".onus/approaches/refactor.md", LOCAL);
  for (const [file, text] of Object.entries(files)) put(file, text);
  commit("base");
  git("tag", "base");
  const lockPath = (sprint) => join(root, "acceptance", sprint, "LOCK.json");
  return {
    root, git, put, commit,
    remove: (file) => rmSync(join(root, file), { force: true }),
    run: (...args) => onus(root, ...args),
    /** Write the sprint `s`: its request and its checks, { name: text }. */
    sprint: (checks, name = "s") => { put(`acceptance/${name}/REQUEST.md`, "Change the structure, not the behaviour.\n"); for (const [f, text] of Object.entries(checks)) put(`acceptance/${name}/${f}`, text); },
    locked: (sprint = "s") => existsSync(lockPath(sprint)),
    lock: (sprint = "s") => JSON.parse(readFileSync(lockPath(sprint), "utf8")),
  };
}

/** `onus lock s --no-tests <args>` must lock: exit 0 and a LOCK.json. Returns the lock. */
export function locks(p, what, ...args) {
  const r = p.run("lock", "s", "--no-tests", ...args);
  if (r.code !== 0 || !p.locked()) fail(`${what}: wanted \`onus lock s ${args.join(" ")}\` to lock (exit 0, a LOCK.json), got ${short(r)}`);
  return p.lock();
}

/** `onus lock s --no-tests <args>` must refuse: an exit that is not 0, a message of the command (no crash), and no LOCK.json. Returns the output. */
export function refuses(p, what, ...args) {
  const r = p.run("lock", "s", "--no-tests", ...args);
  if (r.code === 0 || p.locked()) fail(`${what}: wanted \`onus lock s ${args.join(" ")}\` to refuse and write no LOCK.json, got ${short(r)}${p.locked() ? ", and a LOCK.json" : ""}`);
  if (typeof r.code !== "number" || /^\s+at .+:\d+:\d+\)?$/m.test(r.text)) fail(`${what}: \`onus lock s ${args.join(" ")}\` broke; it did not refuse with a message: ${short(r)}`);
  return r.text;
}

/**
 * The check files that LOCK.json marks as kept. A mark is a key that holds "keep" or "kept": in the entry of the
 * check (an object with `file`), with a value that is not false; or anywhere, with a list or an object that names
 * the file.
 */
export function kept(lock) {
  const out = new Set();
  const isKey = (k) => /ke(ep|pt)/i.test(k);
  const names = (v) => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(names) : v && typeof v === "object" ? (typeof v.file === "string" ? [v.file] : Object.entries(v).filter(([, x]) => x).map(([k]) => k)) : []);
  const walk = (v) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== "object") return;
    for (const [k, x] of Object.entries(v)) {
      if (isKey(k)) {
        if (x && typeof x === "object") names(x).forEach((n) => out.add(n));
        else if (x && typeof v.file === "string") out.add(v.file);
      } else walk(x);
    }
  };
  walk(lock);
  return [...out].map((f) => f.split("/").pop()).sort();
}

export function check(body) {
  try {
    console.log(body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}
