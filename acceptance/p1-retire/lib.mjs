// Shared by the checks of p1-retire. "not met" (exit 1): the work is not there.
// "fixture error" (exit 2): something that is there before this sprint is missing.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const RETIRED = "acceptance/RETIRED.md";
export const TARGET = "acceptance/plan-r8/1-revision-8.mjs";
export const STEP = "Each locked check of each sprint still passes";

export const fixture = (m) => { console.error(`fixture error: ${m}`); process.exit(2); };
export const fail = (m) => { console.error(`not met: ${m}`); process.exit(1); };
export const ok = (m) => console.log(`ok: ${m}`);

/** The list lines of RETIRED.md as { path, reason, line }; null when the file is missing. */
export function retired(text = existsSync(join(ROOT, RETIRED)) ? readFileSync(join(ROOT, RETIRED), "utf8") : null) {
  if (text === null) return null;
  return text.split("\n").filter((l) => l.startsWith("- ")).map((line) => {
    const m = /^- (\S+?): (\S.*)$/.exec(line.trimEnd());
    return m ? { path: m[1], reason: m[2], line } : { path: null, reason: null, line };
  });
}
