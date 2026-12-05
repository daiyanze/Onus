// Shared by the checks of w1-plan: read the plan, find revision 9 and its
// section "The lead and the writer", report. A thing that is there before
// this sprint and is not there ends as a "fixture error" (exit 2); what the
// work must add ends as "not met" (exit 1).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const PLAN = "docs/plans/assurance-layer.md";
export const R9 = "Revision 9 (owner, chat, 2026-12-06)";
export const PART = "The lead and the writer";
// The base branch of the sprint. sprint/W1 pointed at 6b72c11 when the checks were written.
const BASES = ["origin/sprint/W1", "sprint/W1", "6b72c11"];

export const fixture = (message) => { console.error(`fixture error: ${message}`); process.exit(2); };
export const fail = (message) => { console.error(`not met: ${message}`); process.exit(1); };
export const ok = (message) => console.log(`ok: ${message}`);

export function read(rel) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) fixture(`${rel} is missing`);
  return readFileSync(path, "utf8");
}

const run = (args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 });
export function git(...args) {
  try { return run(args); }
  catch (e) { fixture(`git ${args.join(" ")} failed: ${`${e.stderr ?? e.message}`.trim().split("\n")[0]}`); }
}

/** The first of origin/sprint/W1, sprint/W1, 6b72c11 that git knows. */
export function base() {
  for (const b of BASES) { try { run(["rev-parse", "--verify", "--quiet", `${b}^{commit}`]); return b; } catch {} }
  fixture(`git knows none of ${BASES.join(", ")}`);
}

/** Paths under `dirs` that differ from the base or are new and not ignored. */
export function changedFrom(b, ...dirs) {
  const changed = git("diff", "--name-only", b, "--", ...dirs).split("\n").filter(Boolean);
  const untracked = git("ls-files", "--others", "--exclude-standard", "--", ...dirs).split("\n").filter(Boolean);
  return [...changed, ...untracked];
}

export const plan = () => read(PLAN);

/** The text of the "## " section whose heading starts with `start`, up to the next "## " heading; null when there is none. */
export function section(text, start) {
  const lines = text.split("\n");
  const i = lines.findIndex((l) => l.startsWith(`## ${start}`));
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && !lines[j].startsWith("## ")) j++;
  return lines.slice(i, j).join("\n");
}

/**
 * The section "The lead and the writer" of revision 9: a heading in revision 9
 * that names it, up to the next heading of the same or a higher level in
 * revision 9 (or all of revision 9 when its own heading names it). Ends the
 * check as "not met" when it is not there.
 */
export function leadWriter() {
  const r9 = section(plan(), R9);
  if (!r9) fail(`the plan has no heading "## ${R9}"`);
  const lines = r9.split("\n");
  if (lines[0].includes(PART)) return r9;
  const i = lines.findIndex((l) => /^#{3,6}\s/.test(l) && l.includes(PART));
  if (i < 0) fail(`revision 9 has no section "${PART}"`);
  const level = lines[i].match(/^#+/)[0].length;
  let j = i + 1;
  while (j < lines.length && !(lines[j].match(/^(#+)\s/) && lines[j].match(/^#+/)[0].length <= level)) j++;
  return lines.slice(i, j).join("\n");
}

/** Units of text: each paragraph (lines with no empty line between them) and each table row. */
export function blocks(text) {
  const out = [];
  for (const b of text.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)) {
    const rows = b.split("\n").filter((l) => l.startsWith("|"));
    out.push(b, ...rows);
  }
  return out;
}

/** Units of text: each list item, table row or paragraph line group, with its wrapped lines. */
export function items(text) {
  const out = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) { out.push(""); continue; }
    if (/^\s*([-*+]|\d+[.)]|\|)\s/.test(line) || line.startsWith("|") || !out.length || out[out.length - 1] === "") out.push(line.trim());
    else out[out.length - 1] += ` ${line.trim()}`;
  }
  return out.filter(Boolean);
}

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
