// Shared by the checks of claude-confirmed. A thing that exists before this
// sprint and is not there ends as a "fixture error" (exit 2); what the work
// must change ends as "not met" (exit 1).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const fixture = (m) => { console.error(`fixture error: ${m}`); process.exit(2); };
export const fail = (m) => { console.error(`not met: ${m}`); process.exit(1); };
export const ok = (m) => console.log(`ok: ${m}`);

export function read(rel) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) fixture(`${rel} is missing`);
  return readFileSync(path, "utf8");
}

/** The first table row whose first cell is `name`, as text. */
export function row(text, name) {
  const re = new RegExp(`^\\|\\s*${name.replace(/[()]/g, "\\$&")}\\s*\\|.*$`, "m");
  const m = text.match(re);
  return m ? m[0] : null;
}

/** The lines that are not table rows and not in a code fence. */
export function prose(text) {
  const out = [];
  let fence = false;
  for (const l of text.split("\n")) {
    if (/^\s*(```|~~~)/.test(l)) { fence = !fence; continue; }
    if (!fence && !l.trimStart().startsWith("|")) out.push(l);
  }
  return out.join("\n");
}

// English. A dot splits only when space or the end follows it, so "2.1.323" stays whole.
export const enSentences = (t) => t.split(/\.(?:\s|$)|\n\s*\n|\n- /);
export const enClauses = (t) => t.split(/[;:,]\s|\.(?:\s|$)|\n/);
export const enNegConfirm = /\bnot\b(?:\s+\w+){0,2}\s+confirmed|\bunconfirmed/i;
export const enNotRun = /\bnot\b(?:\s+\w+){0,2}\s+(?:run|tried)\b|\bno\s+trial\s+runs?\b|\bdid\s+not\s+run\b/i;
export const enConfirm = /confirmed/i;

// Chinese.
export const zhSentences = (t) => t.split(/[。\n]/);
export const zhClauses = (t) => t.split(/[，。；：,;\n]/);
export const zhNegConfirm = /(未|没有|没|尚未|还没有|不)[^，。；：]{0,8}确认/;
export const zhNotRun = /(还没有|没有|未|尚未|没)[^，。；：]{0,6}(做|运行|试运行|跑)/;
export const zhConfirm = /确认/;

export const RUN = /`onus run`|onus\.mjs run/;
export const CC = /Claude Code/;
export const CODEX = /Codex/;
