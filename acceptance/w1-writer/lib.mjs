// Shared by the checks of w1-writer: read the files a reader of the skill
// sees (skills/onus/SKILL.md, skills/onus/writer.md, the READMEs, AGENTS.md)
// and cut them into units of text. A thing that is there before this sprint
// and is not there ends as a "fixture error" (exit 2); what the work must add
// ends as "not met" (exit 1).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const SKILL = "skills/onus/SKILL.md";
export const WRITER = "skills/onus/writer.md";
// The commit that sprint/W1 pointed at when these checks were written.
export const BASE = "41bbeff";

export const fixture = (m) => { console.error(`fixture error: ${m}`); process.exit(2); };
export const fail = (m) => { console.error(`not met: ${m}`); process.exit(1); };
export const ok = (m) => console.log(`ok: ${m}`);

export const has = (rel) => existsSync(join(ROOT, rel));
export function read(rel) {
  if (!has(rel)) fixture(`${rel} is missing`);
  return readFileSync(join(ROOT, rel), "utf8");
}
/** The file the work must add: a missing file is "not met", not a fixture error. */
export function readNew(rel) {
  if (!has(rel)) fail(`${rel} is missing`);
  return readFileSync(join(ROOT, rel), "utf8");
}
export const lineCount = (text) => text.trimEnd().split("\n").length;
/** One line, no markdown marks, so that a phrase broken over two lines is found. */
export const flat = (s) => s.replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();

/** The text of the "## " section whose heading starts with `start`; null when there is none. */
export function section(text, start) {
  const lines = text.split("\n");
  const i = lines.findIndex((l) => l.startsWith(`## ${start}`));
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && !lines[j].startsWith("## ")) j++;
  return lines.slice(i, j).join("\n");
}

/** The numbered steps of a text (`1.` at the start of a line, with the lines that follow it), each flat. */
export function steps(text) {
  const out = [];
  for (const line of text.split("\n")) {
    if (/^\s{0,3}\d+[.)]\s/.test(line)) out.push(line);
    else if (/^#{1,6}\s/.test(line) || !line.trim()) out.push(null);
    else if (out.length && out.at(-1) !== null && /^\s+\S/.test(line)) out[out.length - 1] += ` ${line}`;
    else out.push(null);
  }
  return out.filter(Boolean).map(flat);
}

/** Units of text: each list item (numbered or not), table row, or paragraph, with its wrapped lines, flat. */
export function items(text) {
  const out = [];
  for (const line of text.replace(/^---\n[\s\S]*?\n---\n/, "").split("\n")) {
    if (!line.trim() || /^#{1,6}\s/.test(line)) { out.push(""); continue; }
    if (/^\s*([-*+]|\d+[.)])\s/.test(line) || line.startsWith("|") || !out.length || out.at(-1) === "") out.push(line);
    else out[out.length - 1] += ` ${line}`;
  }
  return out.filter(Boolean).map(flat);
}

/** The sentences of the units. */
export const sentences = (units) => units.flatMap((u) => u.split(/(?<=[.!?])\s+(?=[A-Z`*(])/));

/** The first unit that has each pattern of `want` ([label, regex]); else the labels the closest unit lacks. */
export function find(units, want) {
  let best = null;
  for (const u of units) {
    const missing = want.filter(([, re]) => !re.test(u)).map(([w]) => w);
    if (!missing.length) return { unit: u, missing: [] };
    if (!best || missing.length < best.missing.length) best = { unit: u, missing };
  }
  return best ?? { unit: null, missing: want.map(([w]) => w) };
}

/** The lead's steps: the numbered steps of the section "Steps" of SKILL.md. */
export function leadSteps() {
  const s = section(read(SKILL), "Steps");
  if (!s) fixture(`${SKILL} has no section "## Steps"`);
  const list = steps(s);
  if (list.length < 4) fixture(`${SKILL} has ${list.length} numbered steps under "## Steps"`);
  return { text: s, list };
}

/** The steps of SKILL.md that start the writer: those that name writer.md. "not met" when there is none. */
export function writerSteps() {
  const { list } = leadSteps();
  const w = list.filter((s) => /writer\.md/.test(s));
  if (!w.length) fail(`no step of ${SKILL} names writer.md: the lead does not start a writer with its brief`);
  return w;
}

const run = (args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 });
export function git(...args) {
  try { return run(args); }
  catch (e) { fixture(`git ${args.join(" ")} failed: ${`${e.stderr ?? e.message}`.trim().split("\n")[0]}`); }
}
/** Paths under `paths` that differ from `b` in the working tree, or are new and not ignored. */
export function changedFrom(b, ...paths) {
  const changed = git("diff", "--name-only", b, "--", ...paths).split("\n").filter(Boolean);
  const untracked = git("ls-files", "--others", "--exclude-standard", "--", ...paths).split("\n").filter(Boolean);
  return [...changed, ...untracked];
}
