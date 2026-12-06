// Shared by the checks of g3-records: read the records, the base, and report.
// A thing that exists before this sprint and is not there ends as a
// "fixture error" (exit 2); what the work must add ends as "not met" (exit 1).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
/** The head of `main` when this sprint was cut: the records before the work. */
export const BASE = "a6afc41cfffaad18d8657ae6e7affb19f4f28616";

export const fixture = (message) => { console.error(`fixture error: ${message}`); process.exit(2); };
export const fail = (message) => { console.error(`not met: ${message}`); process.exit(1); };
export const ok = (message) => console.log(`ok: ${message}`);

/** The text of a file that is there before this sprint. */
export function read(rel) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) fixture(`${rel} is missing`);
  return readFileSync(path, "utf8");
}

/** The text of a file at the base commit. */
export function readBase(rel) {
  try {
    return execFileSync("git", ["show", `${BASE}:${rel}`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch {
    fixture(`cannot read ${rel} at ${BASE.slice(0, 7)} (no git history?)`);
  }
}

/** The files git tracks in the work tree. */
export function tracked() {
  try {
    return execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  } catch {
    fixture("git ls-files failed");
  }
}

/** The skills of the old method: in bench/legacy/skills/ and not in skills/. */
export function goneSkills() {
  const files = tracked();
  const legacy = new Set(files.filter((f) => f.startsWith("bench/legacy/skills/")).map((f) => f.split("/")[3]));
  const shipped = new Set(files.filter((f) => f.startsWith("skills/")).map((f) => f.split("/")[1]));
  const gone = [...legacy].filter((s) => !shipped.has(s)).sort();
  if (!gone.length) fixture("bench/legacy/skills/ holds no skill");
  return gone;
}

/** Split a markdown text into sections: { heading, body } for each "## " line. */
export function sections(text) {
  const out = [];
  let cur = { heading: "", body: [] };
  for (const line of text.split("\n")) {
    if (line.startsWith("## ")) { out.push(cur); cur = { heading: line.slice(3).trim(), body: [] }; }
    else cur.body.push(line);
  }
  out.push(cur);
  return out.map((s) => ({ heading: s.heading, body: s.body.join("\n") }));
}

/** The cells of a markdown table row, or null for a line that is not a row. */
export function cells(line) {
  const t = line.trim();
  if (!t.startsWith("|") || !t.endsWith("|")) return null;
  return t.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim());
}

/** The table that comes first after the heading `heading`: { header, rows } (rows of cells). */
export function tableUnder(text, heading) {
  const sec = sections(text).find((s) => s.heading === heading);
  if (!sec) return null;
  const rows = sec.body.split("\n").map(cells).filter(Boolean);
  if (rows.length < 2) return null;
  return { header: rows[0], rows: rows.slice(2) };
}

export const BREAKER = /breaker[\s-]?delta|breakerdelta/i;
/** The URLs of the text that point to Breaker Delta. */
export const breakerLinks = (text) => (text.match(/https?:\/\/[^\s)>\]]+/g) || []).filter((u) => BREAKER.test(u));
