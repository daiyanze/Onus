// Shared by the checks of p3-root-cause: the CLI, driven at the root or in a
// temporary git repository of a project, and the parts of an approach file.
// A step that needs only what exists before this sprint ends as a fixture
// error (exit 2); what the work lacks ends as "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const NAME = "root-cause";
export const APPROACHES = "skills/onus/approaches";
export const FILE = `${APPROACHES}/${NAME}.md`;
export const PARTS = ["When", "Steps", "Proof", "Do not", "Source"];
const CLI = join(ROOT, "scripts", "onus.mjs");
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };
export const short = (r) => `exit ${r.code} and "${r.text.split("\n").slice(-3).join(" | ")}"`;
export const lines = (text) => text.trimEnd().split("\n").length;

/** `onus <args>` in `cwd`: the exit code, and stdout and stderr as one text. */
export function onus(cwd, ...args) {
  if (!existsSync(CLI)) fixture("scripts/onus.mjs is missing");
  const r = spawnSync("node", [CLI, ...args], { cwd, encoding: "utf8", env, timeout: 60_000 });
  return { code: r.status ?? r.signal ?? "error", text: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim() };
}

/** The text of a file of the repository, or null. */
export const read = (file) => (existsSync(join(ROOT, file)) ? readFileSync(join(ROOT, file), "utf8") : null);

/** The approach file of this sprint: its text and its parts. "not met" when it is not there or lacks a part. */
export function approach() {
  for (const f of [`${APPROACHES}/INDEX.md`, `${APPROACHES}/text-to-checks.md`]) if (read(f) === null) fixture(`${f} is missing`);
  const text = read(FILE);
  if (text === null) fail(`${FILE} is not there`);
  const got = parts(text);
  for (const name of PARTS) if (!(name in got) || !got[name].trim()) fail(`${FILE} has no part \`## ${name}\` with text (its parts: ${Object.keys(got).join(", ") || "none"})`);
  return { text, parts: got };
}

/** The parts of a markdown file: { name: body text } for each `## name` heading, in the order of the file. */
export function parts(text) {
  const out = {};
  let name = null;
  for (const row of text.split("\n")) {
    const h = /^##\s+(.+?)\s*$/.exec(row);
    if (h) { name = h[1]; out[name] = ""; } else if (name) out[name] += `${row}\n`;
  }
  return out;
}

/** The list items of a part (`- `, `* ` or `1. `), each as one line of text with its wrapped lines. */
export function items(body) {
  const out = [];
  for (const row of body.split("\n")) {
    if (/^\s*(?:[-*]|\d+[.)])\s+/.test(row)) out.push(row.replace(/^\s*(?:[-*]|\d+[.)])\s+/, ""));
    else if (out.length && row.trim()) out[out.length - 1] += ` ${row.trim()}`;
    else if (out.length && !row.trim()) out.push(null);
  }
  return out.filter((x) => x !== null).map((x) => x.replace(/\s+/g, " ").trim());
}
/** The numbered items only. */
export const numbered = (body) => items(body.split("\n").filter((r) => !/^\s*[-*]\s+/.test(r)).join("\n"));

/** Text in one line, lower case, with no emphasis marks. Backticks stay out too. */
export const flat = (s) => s.replace(/[`*_]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** A temporary git repository of a project, removed when the check ends. */
export function project() {
  const root = mkdtempSync(join(tmpdir(), "onus-p3rc-"));
  dirs.push(root);
  const git = (...args) => {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env });
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout;
  };
  for (const args of [["init", "-q", "-b", "main"], ["config", "user.email", "t@example.com"], ["config", "user.name", "t"], ["config", "commit.gpgsign", "false"]]) git(...args);
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const get = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  put("README.md", "A small project.\n");
  commit("start");
  return { root, put, get, commit, onus: (...args) => onus(root, ...args) };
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
