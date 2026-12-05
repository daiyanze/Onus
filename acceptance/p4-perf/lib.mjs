// Shared by the checks of p4-perf: the approach file and its parts,
// and the CLI, driven at the root or in a temporary git repository. A step
// that needs only what exists before this sprint ends as a fixture error
// (exit 2); what the work lacks ends as "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const APPROACHES = "skills/onus/approaches";
export const NAME = "perf";
export const FILE = `${APPROACHES}/${NAME}.md`;
export const PARTS = ["When", "Steps", "Proof", "Do not", "Source"];
const CLI = join(ROOT, "scripts", "onus.mjs");
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** `onus <args>` in `cwd`: the exit code, and stdout and stderr as one text. */
export function onus(cwd, ...args) {
  const r = spawnSync("node", [CLI, ...args], { cwd, encoding: "utf8", env, timeout: 30_000 });
  return { code: r.status ?? r.signal ?? "error", text: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim() };
}

/** The command as it is before this sprint: it is there, and it accepts the shipped approach text-to-checks. */
export function today() {
  if (!existsSync(CLI)) fixture("scripts/onus.mjs is missing");
  const known = `${APPROACHES}/text-to-checks.md`;
  if (!existsSync(join(ROOT, known))) fixture(`${known} is missing`);
  const r = onus(ROOT, "workflow", known);
  if (r.code !== 0) fixture(`onus workflow on the shipped text-to-checks.md gave ${short(r)}, not exit 0`);
}

/** A temporary git repository of a project, removed when the check ends. */
export function project() {
  const root = mkdtempSync(join(tmpdir(), "onus-p4-"));
  dirs.push(root);
  const git = (...args) => {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env });
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
  };
  for (const args of [["init", "-q", "-b", "main"], ["config", "user.email", "t@example.com"], ["config", "user.name", "t"], ["config", "commit.gpgsign", "false"]]) git(...args);
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  return { root, put, git, onus: (...args) => onus(root, ...args), read: (file) => readFileSync(join(root, file), "utf8") };
}

/** The parts of a markdown file: { name: body text } for each `## name` heading. */
export function parts(text) {
  const out = {};
  let name = null;
  for (const row of text.split("\n")) {
    const h = /^##\s+(.+?)\s*$/.exec(row);
    if (h) { name = h[1]; out[name] = ""; } else if (name) out[name] += `${row}\n`;
  }
  return out;
}

/** The approach file of this sprint: its text and its parts. "not met" when the file or the named part is not there. */
export function approach(...needs) {
  if (!existsSync(join(ROOT, FILE))) fail(`${FILE} is not there`);
  const text = readFileSync(join(ROOT, FILE), "utf8");
  const got = parts(text);
  for (const name of needs) if (!(got[name] ?? "").trim()) fail(`${FILE} has no part \`## ${name}\` with text (its parts: ${Object.keys(got).join(", ") || "none"})`);
  return { text, parts: got };
}

/** The items of a part: each list item or numbered step with the lines that continue it, as one line of text. */
export function items(body, marker = /^\s*(?:[-*]|\d+[.)])\s+/) {
  const out = [];
  let open = false;
  for (const row of body.split("\n")) {
    if (marker.test(row)) { out.push(row.replace(marker, "").trim()); open = true; }
    else if (!row.trim()) open = false;
    else if (open && /^\s/.test(row)) out[out.length - 1] += ` ${row.trim()}`;
    else open = false;
  }
  return out;
}

/** Text with no markdown marks, list markers, case or extra space, to compare words. */
export const plain = (s) => s.replace(/^\s*(?:[-*]|\d+[.)])\s+/gm, " ").replace(/[`*_]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

export const short = (r) => `exit ${r.code} and "${r.text.split("\n").slice(-3).join(" | ")}"`;
export const lines = (text) => text.trimEnd().split("\n").length;

/** The names in `terms` ([name, pattern] pairs) that `text` does not hold. */
export const lacks = (text, terms) => terms.filter(([, re]) => !re.test(text)).map(([name]) => name);

export function check(body) {
  try {
    console.log(body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}

/** The blocks of a part, each as plain text: a list item with the lines that continue it, or a paragraph. */
export const blocks = (body) => body.split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+[.)])\s)/).map(plain).filter(Boolean);

/** "not met" unless one block of `body` holds each of `terms`; the message names what the nearest block lacks. */
export function oneBlock(body, terms, what) {
  const best = blocks(body).map((b) => lacks(b, terms)).sort((a, b) => a.length - b.length)[0] ?? terms.map(([n]) => n);
  if (best.length) fail(`no list item or paragraph of the Proof part of ${FILE} says ${what}; the nearest lacks: ${best.join("; ")}`);
}
