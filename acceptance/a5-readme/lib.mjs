// Shared by the checks of a5-readme: read the two README files and report.
// A thing that exists before this sprint and is not there ends as a
// "fixture error" (exit 2); what the work must add ends as "not met" (exit 1).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const EN = "README.md";
export const ZH = "README.zh-CN.md";
export const COMMANDS = ["lock", "verify", "run", "ci", "tokens", "note", "spec", "workflow"];

export const fixture = (message) => { console.error(`fixture error: ${message}`); process.exit(2); };
export const fail = (message) => { console.error(`not met: ${message}`); process.exit(1); };
export const ok = (message) => console.log(`ok: ${message}`);

/** The text of a file that is there before this sprint. */
export function read(rel) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) fixture(`${rel} is missing`);
  return readFileSync(path, "utf8");
}

/** The lines of a text, with no empty lines counted at its end. */
export const lines = (text) => text.trimEnd().split("\n");

/** The commands that the text does not name as `onus <command>` or `onus.mjs <command>`. */
export const missingCommands = (text) => COMMANDS.filter((c) => !new RegExp(`\\bonus(\\.mjs)?\\s+${c}\\b`).test(text));

/** The count of lines that start with "## ". */
export const sections = (text) => text.split("\n").filter((l) => l.startsWith("## ")).length;
