// Helpers for the a5-cut checks. Read-only on the repository.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export const root = process.cwd();
export const OLD = ["take-case", "docket", "brief", "charter", "cross-examine", "evidence-kit", "exhibit"];
export const KEEP = ["onus", "spec", "petition"];

export function fail(msg) { console.log(`FAIL: ${msg}`); process.exit(1); }
export function fixture(msg) { console.log(`fixture error: ${msg}`); process.exit(2); }
export function pass(msg) { console.log(`ok: ${msg}`); process.exit(0); }

export function read(rel) {
  const p = join(root, rel);
  if (!existsSync(p)) fixture(`${rel} is missing (run the check from the root of the repository)`);
  return readFileSync(p, "utf8");
}
export function readJson(rel) {
  try { return JSON.parse(read(rel)); } catch (e) { fixture(`${rel} is not JSON: ${e.message}`); }
}
export function dirs(rel) {
  const p = join(root, rel);
  if (!existsSync(p)) return null;
  return readdirSync(p).filter((n) => !n.startsWith(".") && statSync(join(p, n)).isDirectory()).sort();
}

/** Old skill names written in backticks: `name`, `/name` or a path `skills/name...` that is not under bench/legacy. */
export function oldInBackticks(text) {
  const found = new Set();
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    const t = m[1].trim();
    if (/bench\/legacy/.test(t)) continue;
    for (const n of OLD) {
      if (t === n || t === `/${n}` || new RegExp(`(^|/)skills/${n}(/|$)`).test(t)) found.add(n);
    }
  }
  return [...found];
}

/** Old skill names as whole words in plain prose (a description). */
export function oldAsWords(text) {
  return OLD.filter((n) => new RegExp(`(?<![\\w-])${n}(?![\\w-])`, "i").test(text));
}

/** Paths under skills/charter, skills/brief or skills/exhibit (not bench/legacy/skills/...). */
export function oldGatePaths(text) {
  return [...new Set([...text.matchAll(/(?<![\w/-])(?:\.\/)?skills\/(charter|brief|exhibit)(?![\w-])/g)].map((m) => `skills/${m[1]}`))];
}
