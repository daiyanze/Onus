// Helper: the README section whose heading is "Setup" (any level, an emoji may precede it).
import { readFileSync } from "node:fs";
import { join } from "node:path";

export function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

/** { text, prose, blocks }: the section, its text outside code fences, and its fenced blocks. */
export function setupSection() {
  const root = process.env.ONUS_ROOT ?? process.cwd();
  const lines = readFileSync(join(root, "README.md"), "utf8").split("\n");
  const out = [], prose = [], blocks = [];
  let level = 0, fenced = false;
  for (const line of lines) {
    const fence = /^\s*(```|~~~)/.test(line);
    const h = !fenced && !fence && line.match(/^(#{1,6})\s+(.*)$/);
    if (h && !level) {
      if (/^(\P{L}*\s)?setup\s*$/iu.test(h[2].trim())) level = h[1].length;
      continue;
    }
    if (!level) continue;
    if (h && h[1].length <= level) break;
    out.push(line);
    if (fence) { fenced = !fenced; if (fenced) blocks.push([]); continue; }
    if (fenced) blocks.at(-1).push(line); else prose.push(line);
  }
  if (!level) fail('README.md has no section with the heading "Setup"');
  return { text: out.join("\n"), prose: prose.join("\n"), blocks: blocks.map((b) => b.join("\n")) };
}
