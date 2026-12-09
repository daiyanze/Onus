// Shared by the checks of bench-python-docs: read bench/README.md as a reader sees its parts, and report.
// No dependency, no network. A thing that is there before this sprint and is missing ends as a "fixture error"
// (exit 2); what the work must add ends as "not met" (exit 1).
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const FILE = "bench/README.md";
/** The head of `main` when this sprint was cut. */
export const BASE = "cf5cd49c5a44799b0612981dd29647deb2ec2b61";

const one = (s) => String(s).replace(/\s*\n\s*/g, " ");
export const fixture = (message) => { console.error(`fixture error: ${one(message)}`); process.exit(2); };
export const fail = (message) => { console.error(`not met: ${one(message)}`); process.exit(1); };
export const ok = (message) => console.log(`ok: ${one(message)}`);
export const short = (s, n = 110) => { const t = one(s).trim(); return JSON.stringify(t.length > n ? `${t.slice(0, n)}…` : t); };

/** The text of bench/README.md. */
export function read() {
  if (!existsSync(join(ROOT, FILE))) fixture(`${FILE} is missing (run the check from the root of the repository)`);
  return readFileSync(join(ROOT, FILE), "utf8").replace(/\r/g, "");
}
export const git = (...args) => spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 });
/** The text of bench/README.md at the base commit. */
export function readBase() {
  try { return execFileSync("git", ["show", `${BASE}:${FILE}`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 }).replace(/\r/g, ""); }
  catch { return fixture(`cannot read ${FILE} at the base ${BASE.slice(0, 7)} (no git history?)`); }
}

/** One line of spaces. */
export const flat = (t) => t.replace(/\s+/g, " ").trim();

/**
 * The units of prose: a paragraph, a list item (with its continuation lines) or a table row, each as one line.
 * A fenced block is no unit. Each unit has `part`: the heading it stands under.
 */
export function units(text) {
  const out = [];
  let cur = null, fence = null, part = "";
  const end = () => { if (cur !== null) out.push({ text: flat(cur), part }); cur = null; };
  for (const line of text.split("\n")) {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fence) { if (f && f[1][0] === fence[0] && f[1].length >= fence.length) fence = null; continue; }
    if (f) { end(); fence = f[1]; continue; }
    const h = line.match(/^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/);
    if (h) { end(); part = h[1]; continue; }
    if (!line.trim()) { end(); continue; }
    if (/^\s*(\||[-*+]\s|\d+[.)]\s)/.test(line)) { end(); cur = line; continue; }
    cur = cur === null ? line : `${cur} ${line}`;
  }
  end();
  return out;
}

/** The units that pass each test of `tests` (regular expressions or functions). */
export const having = (us, ...tests) => us.filter((u) => tests.every((t) => (t instanceof RegExp ? t.test(u.text) : t(u.text))));

/** Run the list WANT of [what, test(units, text)] and collect the ones that do not hold. */
export function missing(want, us, text) {
  return want.filter(([, test]) => !test(us, text)).map(([what]) => what);
}
