// Shared by the checks of m3-words. It reads the three skill files as a reader of the skill sees them, at the end of
// the sprint (see span()), and cuts them into units of text: a list item or a paragraph, with its wrapped lines, with
// no markdown marks. A thing that is there before this sprint and is not there ends as a "fixture error" (exit 2);
// what the work must add ends as "not met" (exit 1). No check runs a test command: `--tests` of the lock runs it.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

export const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
export const SPRINT = "m3-words";
export const SKILL = "skills/onus/SKILL.md";
export const WRITER = "skills/onus/writer.md";
export const SPRINT_WF = "skills/onus/workflows/sprint.md";
export const LIMITS = { [SKILL]: 80, [WRITER]: 40 };
export const WF_MAX = 40;

export const fixture = (m) => { console.error(`fixture error: ${m}`); process.exit(2); };
export const fail = (m) => { console.error(`not met: ${m}`); process.exit(1); };
export const ok = (m) => console.log(m);

const rgit = (...a) => { const r = spawnSync("git", a, { cwd: ROOT, encoding: "utf8" }); return r.status === 0 ? r.stdout : null; };

/**
 * The span of the sprint, fixed in history (never a branch name): the base is the parent of the first commit that
 * adds acceptance/m3-words/LOCK.json, else HEAD; the end is the last commit that touches evidence/m3-words.md, else
 * null (HEAD with the working tree). `at(file)` reads a file at the end; `changed()` lists the files the sprint changed.
 */
export function span() {
  const first = (rgit("log", "--diff-filter=A", "--format=%H", "--", `acceptance/${SPRINT}/LOCK.json`) ?? "").trim().split("\n").filter(Boolean).pop();
  const base = first ? `${first}^` : "HEAD";
  if (rgit("rev-parse", "--verify", "-q", `${base}^{commit}`) === null) fixture(`the base ${base} is not in this clone`);
  const end = (rgit("log", "-1", "--format=%H", "--", `evidence/${SPRINT}.md`) ?? "").trim() || null;
  const at = (file) => {
    if (end) return rgit("show", `${end}:${file}`);
    try { return readFileSync(join(ROOT, file), "utf8"); } catch { return null; }
  };
  const lines = (s) => (s ?? "").split("\n").filter(Boolean);
  const changed = () => end
    ? lines(rgit("diff", "--name-only", base, end))
    : [...new Set([...lines(rgit("diff", "--name-only", base)), ...lines(rgit("ls-files", "--others", "--exclude-standard"))])];
  const list = (dir) => end
    ? lines(rgit("ls-tree", "-r", "--name-only", end, "--", dir))
    : [...new Set([...lines(rgit("ls-files", "--", dir)), ...lines(rgit("ls-files", "--others", "--exclude-standard", "--", dir))])];
  return { base, end, at, changed, list };
}

/** The text of a file at the end of the sprint and its count of lines; a file over its limit is "not met". */
export function read(s, file, max = LIMITS[file]) {
  const text = s.at(file);
  if (text === null) fixture(`${file} is missing`);
  const n = text.replace(/\n+$/, "").split("\n").length;
  if (max && n > max) fail(`${file} has ${n} lines; ${max} at most`);
  return { text, n };
}

/** One line, no markdown marks, so that a phrase broken over two lines is found. */
export const flat = (s) => s.replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();

/** The text of the "## " section whose heading starts with `start`; null when there is none. */
export function section(text, start) {
  const lines = text.split("\n");
  const i = lines.findIndex((l) => l.toLowerCase().startsWith(`## ${start.toLowerCase()}`));
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && !lines[j].startsWith("## ")) j++;
  return lines.slice(i, j).join("\n");
}

/** Units of text: each list item (numbered or not) or paragraph, with its wrapped lines, flat. */
export function items(text) {
  const out = [];
  let fence = false;
  for (const line of text.replace(/^---\n[\s\S]*?\n---\n/, "").split("\n")) {
    if (/^\s*```/.test(line)) { fence = !fence; out.push(""); continue; }
    if (fence) { out.push(line); out.push(""); continue; }
    if (!line.trim() || /^#{1,6}\s/.test(line)) { out.push(""); continue; }
    if (/^\s*([-*+]|\d+[.)])\s/.test(line) || !out.length || out.at(-1) === "") out.push(line);
    else out[out.length - 1] += ` ${line}`;
  }
  return out.filter((u) => u && u.trim()).map(flat);
}

/** The sentences of the units (a colon or semicolon does not end one). */
export const sentences = (units) => units.flatMap((u) => u.split(/(?<=[.!?])\s+(?=[A-Z(])/));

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

/** A short quote of a unit for a pass line. */
export const quote = (u, n = 100) => (u.length > n ? `${u.slice(0, n)}...` : u);

/** "The PR body starts with": the body of a PR, and first / starts with / begins with / at the top. */
export const BODY = /\b(PR|pull request)('s)? (body|description)\b|\bbody of (the|its|the sprint'?s?|your) (sprint )?(PR|pull request)\b|\bbody\b/i;
export const FIRST = /\bfirst\b|\bstart(s|ing)? with\b|\bbegin(s|ning)? with\b|\bopen(s)? with\b|\b(at|on) (the )?top\b|\bheads? (it|the body)\b|\bbefore (the rest|anything|all)\b/i;
