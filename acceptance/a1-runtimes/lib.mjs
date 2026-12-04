// Helper for the a1-runtimes checks: find the README section on the runtimes of `onus run`.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const root = process.env.ONUS_ROOT ?? process.cwd();
export const read = (rel) => readFileSync(join(root, rel), "utf8");
export const fail = (msg) => { console.error(`FAIL: ${msg}`); process.exit(1); };
export const RUNTIMES = [{ name: "Claude Code", bin: "claude", start: "claude -p" }, { name: "Codex", bin: "codex", start: "codex exec" }];

/** The one README section (heading to next heading) that names both runtime commands. */
export function runtimeSection() {
  const chunks = [];
  let fence = false;
  for (const line of read("README.md").split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (!chunks.length || (!fence && /^#{1,6}\s/.test(line))) chunks.push([]);
    chunks.at(-1).push(line);
  }
  const hits = chunks.map((c) => c.join("\n")).filter((t) => RUNTIMES.some((r) => t.includes(r.start)));
  if (hits.length === 0) fail("README.md has no section with the runtime commands (`claude -p`, `codex exec`)");
  if (hits.length > 1) fail(`the runtime commands are spread over ${hits.length} README sections; the request asks for one`);
  const text = hits[0];
  for (const r of RUNTIMES) if (!text.includes(r.start)) fail(`the runtimes section has no \`${r.start}\` (${r.name})`);
  if (!/onus(\.mjs)?\s+run\b/.test(text)) fail("the section with the runtime commands is not about `onus run`");
  return text;
}
