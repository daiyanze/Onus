// Shared by the checks of plan-r8: read the plan, cut it into its parts, report.
// A thing that is there before this sprint and is not there ends as a
// "fixture error" (exit 2); what the work must add ends as "not met" (exit 1).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const BASE = "92bf6a4";
export const PLAN = "docs/plans/assurance-layer.md";

export const fixture = (message) => { console.error(`fixture error: ${message}`); process.exit(2); };
export const fail = (message) => { console.error(`not met: ${message}`); process.exit(1); };
export const ok = (message) => console.log(`ok: ${message}`);

export function read(rel) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) fixture(`${rel} is missing`);
  return readFileSync(path, "utf8");
}

export function git(...args) {
  try { return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 }); }
  catch (e) { fixture(`git ${args.join(" ")} failed: ${`${e.stderr ?? e.message}`.trim().split("\n")[0]}`); }
}

export const plan = () => read(PLAN);
export const basePlan = () => git("show", `${BASE}:${PLAN}`);

/** The text of the "## " section whose heading starts with `start`, up to the next "## " heading; null when there is none. */
export function section(text, start) {
  const lines = text.split("\n");
  const i = lines.findIndex((l) => l.startsWith(`## ${start}`));
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && !lines[j].startsWith("## ")) j++;
  return lines.slice(i, j).join("\n");
}

/** Blocks of consecutive lines that are not empty. */
export const blocks = (text) => text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

/** The table that follows the "**Not in the core.**" line: { header, rows }, each row a list of cells. */
export function notInCore(text) {
  const lines = text.split("\n");
  const i = lines.findIndex((l) => l.includes("**Not in the core.**"));
  if (i < 0) fixture(`the plan has no "**Not in the core.**" table`);
  let j = i;
  while (j < lines.length && !lines[j].startsWith("|")) j++;
  const table = [];
  while (j < lines.length && lines[j].startsWith("|")) table.push(lines[j++]);
  const cells = (l) => l.replace(/^\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim());
  return { header: cells(table[0] ?? "|"), rows: table.slice(2).map(cells), raw: table.slice(2) };
}

/**
 * The text that defines the approach `name` in `text`: a table row that starts
 * with it (with the table's header), or the lines from a bold or heading line
 * that names it up to the next such line of another approach.
 */
export const APPROACHES = ["text-to-checks", "root-cause", "refactor", "investigate", "perf", "prototype", "no-fit"];
export function definition(text, name) {
  const lines = text.split("\n");
  const names = (l) => APPROACHES.filter((n) => new RegExp("`" + n + "`").test(l));
  const head = (l) => { const m = l.match(/^\s*(?:#{3,}\s*(.*)|[-*]?\s*\*\*(.+?)\*\*)/); return m ? (m[1] ?? m[2]) : ""; };
  const starts = (l) => names(head(l)).length > 0;
  const row = lines.findIndex((l) => new RegExp("^\\|\\s*(\\*\\*)?`" + name + "`").test(l));
  if (row >= 0) {
    let h = row;
    while (h > 0 && lines[h - 1].startsWith("|")) h--;
    return `${lines[h]}\n${lines[row]}`;
  }
  const i = lines.findIndex((l) => names(head(l)).includes(name));
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && !lines[j].startsWith("## ") && !(starts(lines[j]) && !names(head(lines[j])).includes(name))) j++;
  return lines.slice(i, j).join("\n");
}

/** The lines of the head plan that the base plan does not have. */
export function addedLines() {
  const base = new Set(basePlan().split("\n"));
  return plan().split("\n").filter((l) => l.trim() && !base.has(l));
}
