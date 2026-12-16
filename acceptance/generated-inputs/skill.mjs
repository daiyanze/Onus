// Helper for the checks of generated-inputs: the text of a skill, and a section of it.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.env.ONUS_ROOT ?? process.cwd();
/** The text of skills/<name>/SKILL.md. */
export const skill = (name) => readFileSync(join(ROOT, "skills", name, "SKILL.md"), "utf8");
/** The numbered step of the onus skill that starts with "<n>. **<title>" up to the next numbered step or heading. */
export function step(text, title) {
  const m = new RegExp(`^\\d+\\. \\*\\*${title}[\\s\\S]*?(?=^\\d+\\. \\*\\*|^## )`, "m").exec(text);
  return m ? m[0] : "";
}
/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }
