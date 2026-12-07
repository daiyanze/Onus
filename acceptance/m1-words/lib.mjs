// Shared by the checks of m1-words: read skills/onus/SKILL.md as a reader of
// the skill sees it and cut it into units of text. A thing that is there
// before this sprint and is not there ends as a "fixture error" (exit 2);
// what the work must add ends as "not met" (exit 1). No check runs a test
// command: `--tests` of the lock runs it.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const SKILL = "skills/onus/SKILL.md";
export const MAX = 80;

export const fixture = (m) => { console.error(`fixture error: ${m}`); process.exit(2); };
export const fail = (m) => { console.error(`not met: ${m}`); process.exit(1); };
export const ok = (m) => console.log(`ok: ${m}`);

export function skill() {
  const p = join(ROOT, SKILL);
  if (!existsSync(p)) fixture(`${SKILL} is missing`);
  const text = readFileSync(p, "utf8");
  const n = text.trimEnd().split("\n").length;
  if (n > MAX) fail(`${SKILL} has ${n} lines; ${MAX} at most`);
  return { text, n };
}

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

/** Units of text: each list item (numbered or not) or paragraph, with its wrapped lines, flat. */
export function items(text) {
  const out = [];
  for (const line of text.replace(/^---\n[\s\S]*?\n---\n/, "").split("\n")) {
    if (!line.trim() || /^#{1,6}\s/.test(line)) { out.push(""); continue; }
    if (/^\s*([-*+]|\d+[.)])\s/.test(line) || !out.length || out.at(-1) === "") out.push(line);
    else out[out.length - 1] += ` ${line}`;
  }
  return out.filter(Boolean).map(flat);
}

/** The sentences of the units (a colon or semicolon does not end one). */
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

/** The numbered steps of the section "Steps" of SKILL.md, each flat. */
export function leadSteps(text) {
  const s = section(text, "Steps");
  if (!s) fixture(`${SKILL} has no section "## Steps"`);
  const list = items(s).filter((u) => /^\d+[.)]\s/.test(u));
  if (list.length < 4) fixture(`${SKILL} has ${list.length} numbered steps under "## Steps"`);
  return list;
}

export const NEG = /\b(do not|don't|does not|never|not|no|nor|without|instead of)\b/i;
